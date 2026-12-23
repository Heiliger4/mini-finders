"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CalendarClock, Download, FileText, Globe2, GraduationCap, Lightbulb, Wallet, History, Maximize2, Minimize2, Paperclip, Pencil, Plus, Send, Trash2, X } from "lucide-react";
import { AnimatePresence, m as motion } from "framer-motion";
import dynamic from "next/dynamic";
import { usePathname } from "@/lib/navigation";
import { Button } from "@/components/ui/button";
import { sessionId } from "@/lib/api";
import { useAuth } from "@/components/providers/auth-provider";
import { toast } from "sonner";
import { asMessage, chatError, MessageField } from "@/components/chat/MessageField";
import { cn } from "@/lib/cn";
import { showPlanLimit } from "@/components/billing/PlanLimitDialog";
import { useHelp } from "@/components/plans/PaidHelp";

const AssistantMessageContent = dynamic(
  () => import("./AssistantMessageContent").then((mod) => mod.AssistantMessageContent),
  { ssr: false, loading: () => <span className="text-xs text-muted-foreground">…</span> },
);

type Msg = {
  role: "user" | "assistant";
  content: string;
  fileName?: string;
  fileUrl?: string;
};

type ChatSession = {
  id: string;
  title: string;
  createdAt: number;
  messages: Msg[];
};

const QUICK: Array<{ q: string; note: string; icon: React.ElementType }> = [
  { q: "What scholarships match my profile?", note: "Tell me your degree and country", icon: GraduationCap },
  { q: "Find fully funded scholarships", note: "Tuition and living costs covered", icon: Wallet },
  { q: "Which deadlines close this month?", note: "Don't miss the next one", icon: CalendarClock },
  { q: "Best scholarships for studying in Europe", note: "Compare countries and awards", icon: Globe2 },
  { q: "Help me plan my motivation letter", note: "Structure, tone and what to avoid", icon: FileText },
  { q: "Tips for scholarship applications", note: "What winning applications do", icon: Lightbulb },
];

const THINKING = ["Searching the catalogue", "Checking deadlines", "Matching eligibility", "Writing your answer"];

/** The Finders mark: a magnifier with an F in it. */
function Glyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      <circle cx="21" cy="21" r="13.2" strokeWidth="4.6" />
      <path d="M31.2 31.2l9 9" strokeWidth="6" />
      <path d="M16.6 27.2V14.8h9.2M16.6 21h7" strokeWidth="3.6" />
    </svg>
  );
}

/** A softly breathing orb: the advisor's face. */
function Orb({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("advisor-orb relative inline-grid shrink-0 place-items-center rounded-full", className)}>
      <Glyph className="relative size-[62%] text-white drop-shadow" />
    </span>
  );
}

function AiThinkingIndicator() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setStep((n) => (n + 1) % THINKING.length), 1700);
    return () => clearInterval(id);
  }, []);
  return (
    <div role="status" className="flex items-center gap-3 py-1 text-sm text-muted-foreground">
      <Orb className="advisor-orb-busy size-7" />
      <span className="flex items-baseline gap-0.5">
        <span key={step} className="advisor-shimmer font-medium">
          {THINKING[step]}
        </span>
        <span aria-hidden className="flex gap-0.5">
          {[0, 150, 300].map((delay) => (
            <span key={delay} className="size-1 animate-pulse rounded-full bg-primary" style={{ animationDelay: `${delay}ms` }} />
          ))}
        </span>
      </span>
    </div>
  );
}

export function FloatingChatWidget() {
  const { me } = useAuth();
  const pathname = usePathname();
  // Nothing to ask on the sign-in page, and the dashboard has the advisor in its own menu.
  // Also gone for a signed-in plan without the advisor, when the admin set it to hide.
  const advisor = useHelp("chat");
  const hidden = pathname.startsWith("/auth") || pathname.startsWith("/dashboard") || (advisor.signedIn && advisor.hidden);
  // The label shows at the top of a page, then folds to an icon so it does not cover content.
  const [atTop, setAtTop] = useState(true);
  useEffect(() => {
    const onScroll = () => setAtTop(window.scrollY < 120);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const [open, setOpen] = useState(false);
  const [maximized, setMaximized] = useState(false);
  // A friendly nudge a few seconds in, once per visit.
  const [teaser, setTeaser] = useState(false);
  useEffect(() => {
    try {
      if (sessionStorage.getItem("finders_advisor_teaser")) return;
    } catch {
      /* ignore */
    }
    const id = setTimeout(() => setTeaser(true), 7000);
    return () => clearTimeout(id);
  }, []);
  function dismissTeaser() {
    setTeaser(false);
    try {
      sessionStorage.setItem("finders_advisor_teaser", "1");
    } catch {
      /* ignore */
    }
  }
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [resume, setResume] = useState("");
  const [resumeName, setResumeName] = useState("");
  const [resumeFileUrl, setResumeFileUrl] = useState("");
  const [resumeBase64, setResumeBase64] = useState("");
  const [resumeMimeType, setResumeMimeType] = useState("");
  const [busy, setBusy] = useState(false);
  const [billingSource, setBillingSource] = useState<"app" | "own">("app");
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingText, setEditingText] = useState("");

  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string>(() => `session_${Date.now()}`);
  const [showHistory, setShowHistory] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController | null>(null);
  const router = useRouter();

  const historyLimit = me?.features?.chatHistoryLimit ?? 4;

  // Load saved sessions on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem("finders_chat_sessions_v1");
      if (raw) {
        const parsed = JSON.parse(raw) as ChatSession[];
        if (Array.isArray(parsed)) {
          setSessions(parsed.slice(0, historyLimit));
        }
      }
    } catch {
      /* ignore */
    }
  }, [historyLimit]);

  // Sync active messages into sessions array & localStorage
  useEffect(() => {
    if (messages.length === 0) return;
    const firstUserMsg = messages.find((m) => m.role === "user")?.content ?? "New Chat";
    const title = firstUserMsg.length > 35 ? `${firstUserMsg.slice(0, 35)}…` : firstUserMsg;

    setSessions((prev) => {
      const existingIdx = prev.findIndex((s) => s.id === currentSessionId);
      const updatedSession: ChatSession = {
        id: currentSessionId,
        title,
        createdAt: existingIdx >= 0 ? prev[existingIdx].createdAt : Date.now(),
        messages,
      };

      let nextSessions: ChatSession[];
      if (existingIdx >= 0) {
        nextSessions = prev.map((s, idx) => (idx === existingIdx ? updatedSession : s));
      } else {
        nextSessions = [updatedSession, ...prev];
      }

      nextSessions = nextSessions.sort((a, b) => b.createdAt - a.createdAt).slice(0, historyLimit);

      try {
        localStorage.setItem("finders_chat_sessions_v1", JSON.stringify(nextSessions));
      } catch {
        /* ignore */
      }
      return nextSessions;
    });
  }, [messages, currentSessionId, historyLimit]);

  function startNewChat() {
    setCurrentSessionId(`session_${Date.now()}`);
    setMessages([]);
    setResume("");
    setResumeName("");
    setResumeFileUrl("");
    setResumeBase64("");
    setResumeMimeType("");
    setShowHistory(false);
    toast.success("Started a new chat session!");
  }

  function loadSession(s: ChatSession) {
    setCurrentSessionId(s.id);
    setMessages(s.messages);
    setShowHistory(false);
    toast.info(`Loaded chat: "${s.title}"`);
  }

  function deleteSession(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    setSessions((prev) => {
      const next = prev.filter((s) => s.id !== id);
      try {
        localStorage.setItem("finders_chat_sessions_v1", JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
    if (currentSessionId === id) {
      startNewChat();
    }
  }

  function clearAllHistory() {
    setSessions([]);
    localStorage.removeItem("finders_chat_sessions_v1");
    startNewChat();
    toast.success("Cleared all saved chats!");
  }

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, busy]);

  async function send(raw: string) {
    const { content: text, file: long } = asMessage(raw);
    // A very long message travels as a file, together with anything already attached.
    const documentText = long ? [resume, long.text].filter(Boolean).join("\n\n") : resume;
    if (long) setResume(documentText);
    const fileAttached = resumeName || long?.name;
    const fileUrlAttached = resumeFileUrl || long?.url;
    const next = [
      ...messages,
      {
        role: "user" as const,
        content: text,
        fileName: fileAttached || undefined,
        fileUrl: fileUrlAttached || undefined,
      },
    ].slice(-50);
    setMessages([...next, { role: "assistant", content: "" }]);
    setInput("");
    setResumeName("");
    setResumeFileUrl("");
    const b64ToSend = resumeBase64;
    const mimeToSend = resumeMimeType;
    setResumeBase64("");
    setResumeMimeType("");
    setBusy(true);

    abort.current?.abort();
    abort.current = new AbortController();
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: next,
          resumeText: documentText || undefined,
          fileBase64: b64ToSend || undefined,
          fileMimeType: mimeToSend || undefined,
          sessionId: sessionId(),
        }),
        signal: abort.current.signal,
      });
      if (!res.ok || !res.body) {
        const body = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(body.message || `Advisor error (${res.status})`);
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let acc = "";
      let buf = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6).trim();
          if (data === "[DONE]") continue;
          try {
            const json = JSON.parse(data) as {
              source?: "own" | "app";
              limit?: { message?: string };
              choices?: Array<{ delta?: { content?: string } }>;
            };
            if (json.limit) {
              showPlanLimit(json.limit.message || "You've reached the limit of your current plan.");
              continue;
            }
            if (json.source === "own" || json.source === "app") {
              setBillingSource(json.source);
              continue;
            }
            acc += json.choices?.[0]?.delta?.content ?? "";
            setMessages([...next, { role: "assistant", content: acc }]);
          } catch {
            /* ignore */
          }
        }
      }
      if (!acc.trim()) {
        setMessages([
          ...next,
          {
            role: "assistant",
            content: "I could not reach the live model just now, but I can still help. Try asking for fully funded programmes or a specific country.",
          },
        ]);
      }
    } catch (err) {
      const msg =
        err instanceof Error && err.name === "AbortError"
          ? ""
          : chatError(err);
      // Nothing left this computer, so give the text back.
      if (err instanceof TypeError) setInput((now) => now || raw);
      if (msg) setMessages([...next, { role: "assistant", content: msg }]);
    } finally {
      setBusy(false);
    }
  }

  async function reSend(index: number, newText: string) {
    const targetMsg = messages[index];
    if (!targetMsg || targetMsg.role !== "user") return;

    const updatedUserMsg: Msg = {
      role: "user",
      content: newText,
      fileName: targetMsg.fileName,
      fileUrl: targetMsg.fileUrl,
    };
    const next = [...messages.slice(0, index), updatedUserMsg];
    setMessages([...next, { role: "assistant", content: "" }]);
    setBusy(true);

    abort.current?.abort();
    abort.current = new AbortController();

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: next,
          resumeText: resume || undefined,
          fileBase64: resumeBase64 || undefined,
          fileMimeType: resumeMimeType || undefined,
          sessionId: sessionId(),
        }),
        signal: abort.current.signal,
      });

      if (!res.ok || !res.body) {
        const body = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(body.message || `Advisor error (${res.status})`);
      }

      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let acc = "";
      let buf = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6).trim();
          if (data === "[DONE]") continue;
          try {
            const json = JSON.parse(data) as {
              source?: "own" | "app";
              limit?: { message?: string };
              choices?: Array<{ delta?: { content?: string } }>;
            };
            if (json.limit) {
              showPlanLimit(json.limit.message || "You've reached the limit of your current plan.");
              continue;
            }
            if (json.source === "own" || json.source === "app") {
              setBillingSource(json.source);
              continue;
            }
            acc += json.choices?.[0]?.delta?.content ?? "";
            setMessages([...next, { role: "assistant", content: acc }]);
          } catch {
            /* ignore */
          }
        }
      }
    } catch (err) {
      const msg =
        err instanceof Error && err.name === "AbortError"
          ? ""
          : err instanceof Error
          ? err.message
          : "The advisor is unavailable right now.";
      if (msg) setMessages([...next, { role: "assistant", content: msg }]);
    } finally {
      setBusy(false);
    }
  }

  async function onFile(file: File) {
    if (file.size > 5_242_880) {
      toast.error("File size must be under 5MB");
      return;
    }
    try {
      const mime = file.type || (file.name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "text/plain");
      setResumeName(file.name);
      setResumeMimeType(mime);
      setResumeFileUrl(URL.createObjectURL(file));

      // Extract Base64 for Google Gemini multimodal document parsing engine
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        const base64 = result.split(",")[1] ?? "";
        setResumeBase64(base64);
      };
      reader.readAsDataURL(file);

      let extractedText = "";
      if (!file.name.toLowerCase().endsWith(".pdf")) {
        const rawText = await file.text();
        extractedText = rawText.replace(/[\x00-\x09\x0B\x0C\x0E-\x1F]/g, " ").trim();
      } else {
        extractedText = `Attached PDF File: ${file.name}`;
      }

      setResume(extractedText.slice(0, 12000));
      toast.success(`Attached "${file.name}" as top-of-mind guide document!`);
    } catch {
      toast.error("Failed to read attached document.");
    }
  }

  function handleNavigate(href: string) {
    setOpen(false);
    setMaximized(false);
    router.push(href);
  }

  const renderChatBody = () => (
    <div className="flex size-full flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
      {/* Header Bar */}
      <div className="relative flex items-center justify-between border-b border-border px-4 py-3 sm:px-5 z-20">
        <div className="flex items-center gap-3">
          <span className="relative">
            <Orb className={cn("size-10", busy && "advisor-orb-busy")} />
            <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-card bg-emerald-500" />
          </span>
          <div>
            <p className="text-[15px] font-semibold leading-tight">Advisor</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {billingSource === "own" ? "Using your OpenRouter key" : "Answers from the live catalogue"}
            </p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={startNewChat}
            title="Start new chat"
            aria-label="Start new chat"
            className="grid size-9 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Plus className="size-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            title="Saved chat history (Up to 7)"
            aria-label="Saved chat history"
            className={cn(
              "relative grid size-9 cursor-pointer place-items-center rounded-lg transition-colors ",
              showHistory
                ? "bg-primary-soft text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <History className="size-4" />
            {sessions.length > 0 && (
              <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground border border-background shadow-sm">
                {sessions.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMaximized((v) => !v)}
            title={maximized ? "Minimize chat" : "Enlarge chat"}
            aria-label={maximized ? "Minimize chat" : "Enlarge chat"}
            className="grid size-9 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {maximized ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
          </button>
        </div>

        {/* History Dropdown Popup */}
        <AnimatePresence>
          {showHistory && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              className="absolute right-4 top-14 z-30 w-72 rounded-lg border border-border bg-popover p-3 shadow-xl"
            >
              <div className="mb-2 flex items-center justify-between border-b border-border/40 pb-2 px-1">
                <span className="text-xs font-bold text-foreground">Recent chats</span>
                {sessions.length > 0 && (
                  <button
                    type="button"
                    onClick={clearAllHistory}
                    className="text-[11px] font-bold text-destructive hover:underline cursor-pointer"
                  >
                    Clear all
                  </button>
                )}
              </div>

              {sessions.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted-foreground">No saved chats yet.</p>
              ) : (
                <div className="max-h-60 space-y-1.5 overflow-y-auto pr-1">
                  {sessions.map((s) => {
                    const isActive = s.id === currentSessionId;
                    return (
                      <div
                        key={s.id}
                        onClick={() => loadSession(s)}
                        className={cn(
                          "group flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium cursor-pointer transition-colors",
                          isActive
                            ? "bg-primary-soft text-primary"
                            : "hover:bg-muted text-foreground"
                        )}
                      >
                        <div className="truncate min-w-0 pr-2">
                          <p className="truncate">{s.title}</p>
                          <p
                            className={cn(
                              "text-[11px]",
                              "text-muted-foreground"
                            )}
                          >
                            {new Date(s.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} •{" "}
                            {s.messages.length} msgs
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => deleteSession(s.id, e)}
                          title="Delete chat" aria-label="Delete chat"
                          className={cn(
                            "opacity-0 group-hover:opacity-100 focus-visible:opacity-100 max-sm:opacity-100 p-1 transition-opacity cursor-pointer rounded",
                            "text-muted-foreground hover:text-destructive"
                          )}
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Chat Message Scroll Box */}
      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4 text-sm sm:p-6">
        {messages.length === 0 && (
          <div className="space-y-5">
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center pt-1 text-center">
              <Orb className="size-16" />
              <p className="mt-4 text-lg font-semibold tracking-tight">
                {me?.user?.givenName || me?.user?.name
                  ? `Hi ${(me.user.givenName || me.user.name).split(" ")[0]}, where do you want to study?`
                  : "Where do you want to study?"}
              </p>
              <p className="mt-1 max-w-xs text-[13px] text-muted-foreground">
                I search the live catalogue, so every answer links to a real listing.
              </p>
            </motion.div>
            <div className={cn("grid gap-2.5", maximized && "sm:grid-cols-2")}>
              {QUICK.slice(0, maximized ? 6 : 4).map(({ q, note, icon: Icon }, i) => (
                <motion.button
                  key={q}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.08 + i * 0.07 }}
                  onClick={() => void send(q)}
                  className="group flex w-full cursor-pointer items-center gap-3 rounded-xl border border-border px-3.5 py-3 text-left transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary-soft hover:shadow-md"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-foreground">{q}</span>
                    <span className="block text-xs text-muted-foreground">{note}</span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                </motion.button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => {
          const isThinking = busy && i === messages.length - 1 && !m.content;
          if (isThinking) {
            return <AiThinkingIndicator key={i} />;
          }
          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22 }}
              className={cn(m.role === "user" ? "ml-10 flex justify-end" : "mr-4 flex gap-2.5")}
            >
              {m.role === "user" ? (
                editingIndex === i ? (
                  <div className="w-full max-w-xl space-y-2.5 rounded-2xl border border-border/80 bg-card p-3.5 shadow-md">
                    <textarea
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      className="w-full rounded-xl bg-muted/60 p-3 text-sm text-foreground placeholder:text-muted-foreground outline-none border border-border/60 focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none font-medium"
                      rows={3}
                      autoFocus
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingIndex(null)}
                        className="rounded-lg bg-muted px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (editingText.trim()) {
                            setEditingIndex(null);
                            void reSend(i, editingText.trim());
                          }
                        }}
                        className="rounded-lg bg-primary px-3.5 py-1.5 text-xs font-bold text-primary-foreground hover:bg-primary-hover transition-colors cursor-pointer shadow-sm"
                      >
                        Send again
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="group/user-msg relative max-w-[85%] overflow-hidden rounded-2xl rounded-tr-sm bg-gradient-to-br from-primary to-primary-hover px-4 py-3 text-primary-foreground shadow-md">
                    {m.fileName && (
                      <button
                        type="button"
                        onClick={() => {
                          if (m.fileUrl) {
                            const a = document.createElement("a");
                            a.href = m.fileUrl;
                            a.download = m.fileName || "attached-document";
                            a.target = "_blank";
                            a.click();
                          } else {
                            toast.info(`Attached document: ${m.fileName}`);
                          }
                        }}
                        title="Click to view or download attached file"
                        className="mb-2 flex max-w-full items-center gap-2 rounded-xl bg-primary-foreground/20 px-3 py-1.5 text-xs font-bold text-primary-foreground border border-primary-foreground/25 shadow-sm hover:bg-primary-foreground/30 transition-colors cursor-pointer group/file"
                      >
                        <Paperclip className="size-3.5 shrink-0 transition-transform" />
                        <span className="truncate min-w-0 flex-1 max-w-[160px] sm:max-w-[220px]">{m.fileName}</span>
                        <Download className="size-3.5 shrink-0 opacity-80 group-hover/file:opacity-100 transition-colors" />
                      </button>
                    )}
                    <div className="flex items-start justify-between gap-3">
                      <p className="leading-relaxed font-medium text-sm break-words">{m.content}</p>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingIndex(i);
                          setEditingText(m.content);
                        }}
                        title="Edit message" aria-label="Edit message"
                        className="opacity-0 group-hover/user-msg:opacity-100 focus-visible:opacity-100 rounded-lg bg-primary-foreground/20 p-1.5 text-primary-foreground hover:bg-primary-foreground/30 transition-colors cursor-pointer shrink-0"
                      >
                        <Pencil className="size-3.5" />
                      </button>
                    </div>
                  </div>
                )
              ) : (
                <>
                  <Orb className="mt-0.5 size-7" />
                  <div className="min-w-0 flex-1 text-foreground">
                    <AssistantMessageContent content={m.content} onNavigate={handleNavigate} />
                  </div>
                </>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Input Form Bar */}
      <form
        className="flex flex-col gap-2 border-t border-border/60 bg-card p-3.5 sm:p-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (input.trim() && !busy) void send(input.trim());
        }}
      >
        {resumeName && (
          <div className="flex items-center justify-between rounded-lg bg-primary-soft px-3 py-2 text-[13px] text-primary">
            <div className="flex items-center gap-2 truncate min-w-0">
              <Paperclip className="size-3.5 shrink-0 text-primary" />
              <span className="truncate">Attached: <span className="font-extrabold text-foreground">{resumeName}</span></span>
            </div>
            <button
              type="button"
              onClick={() => {
                setResume("");
                setResumeName("");
                setResumeBase64("");
              }}
              className="ml-2 text-muted-foreground hover:text-destructive transition-colors cursor-pointer shrink-0"
              title="Remove document"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}

        <div className="flex items-end gap-2">
          <label
            className={cn(
              "grid size-11 cursor-pointer place-items-center rounded-xl transition-colors shrink-0",
              resumeName
                ? "bg-primary-muted text-primary font-bold shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-primary"
            )}
            title={resumeName ? `Attached: ${resumeName}` : "Attach document (.pdf, .txt, .md)"}
          >
            <Paperclip className={cn("size-4", resumeName && "text-primary")} />
            <input
              type="file"
              accept=".txt,.md,.csv,.pdf,.doc,.docx"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void onFile(f);
              }}
            />
          </label>

          <MessageField
            value={input}
            onValue={setInput}
            onSend={() => { if (input.trim() && !busy) void send(input.trim()); }}
            placeholder="Ask a question" aria-label="Ask the advisor"
            className="flex-1 px-3.5 py-[9px]"
          />
          <Button type="submit" size="icon" disabled={busy} aria-label="Send" className="size-11 shrink-0">
            <Send className="size-4" />
          </Button>
        </div>
      </form>
    </div>
  );

  return (
    <>
      <AnimatePresence>
        {/* Maximized View Modal */}
        {open && maximized && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 sm:p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-scrim/45"
              onClick={() => setMaximized(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.18 }}
              className="relative z-10 size-full max-h-[820px] max-w-[980px]"
            >
              {renderChatBody()}
            </motion.div>
          </div>
        )}

        {/* Floating Non-Maximized View */}
        {open && !maximized && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-x-3 bottom-20 z-[65] h-[min(600px,calc(100dvh-8rem))] sm:inset-x-auto sm:bottom-24 sm:right-6 sm:w-[420px]"
          >
            {renderChatBody()}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {teaser && !open && !hidden && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.95 }}
            className="fixed bottom-[4.75rem] right-4 z-30 max-w-[15rem] rounded-2xl rounded-br-sm border border-border bg-card p-3.5 pr-8 text-sm shadow-xl max-sm:hidden sm:bottom-[5.25rem] sm:right-6"
          >
            <button type="button" onClick={dismissTeaser} aria-label="Dismiss" className="absolute right-2 top-2 cursor-pointer rounded p-0.5 text-muted-foreground hover:text-foreground">
              <X className="size-3.5" />
            </button>
            <button type="button" onClick={() => { dismissTeaser(); setOpen(true); }} className="cursor-pointer text-left">
              <span className="block font-semibold">Not sure where to start?</span>
              <span className="mt-0.5 block text-[13px] text-muted-foreground">Tell me your degree and I&apos;ll find scholarships that fit.</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {!maximized && !hidden && (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? "Close the advisor" : "Ask the advisor"}
          className={cn(
            "advisor-launcher fixed right-4 flex h-12 cursor-pointer items-center gap-2.5 rounded-full bg-primary px-3.5 text-sm font-semibold text-primary-foreground shadow-xl transition-colors hover:bg-primary-hover sm:bottom-6 sm:right-6",
            // Closed, it stays under the menu, filter sheet, and newsletter card.
            open ? "z-[65]" : "z-30",
            // Clear of the apply bar that scholarship pages pin to the bottom on phones.
            pathname.startsWith("/scholarship/") ? "bottom-[5.75rem] lg:bottom-6" : "bottom-4",
          )}
        >
          {open ? <X className="size-5" /> : <Glyph className="size-6" />}
          <span className={cn("hidden", (atTop || open) && "sm:inline")}>{open ? "Close" : "Ask the advisor"}</span>
        </button>
      )}
    </>
  );
}
