"use client";

import { useEffect, useRef, useState } from "react";
import { Paperclip, Send, Plus, History, Trash2, Copy, Check, ExternalLink, Pencil, CheckCircle2, FileText, Bot, BrainCircuit, MessageSquare, Crown, X, ChevronRight, Zap, Compass } from "lucide-react";
import { AnimatePresence, m as motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Button } from "@/components/ui/button";
import { sessionId } from "@/lib/api";
import { useAuth } from "@/components/providers/auth-provider";
import { asMessage, chatError, MessageField } from "@/components/chat/MessageField";
import { AssistantMessageContent } from "@/components/chat/AssistantMessageContent";
import { toast } from "sonner";
import { cn } from "@/lib/cn";
import { useHelp, useHelpAction } from "@/components/plans/PaidHelp";
import { ButtonLink } from "@/components/ui/button-link";
import Link from "next/link";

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

const STARTER_PROMPTS = [
  {
    title: "Matched Fully Funded Grants",
    prompt: "Find fully funded PhD or Master's scholarships matching my profile and country",
    icon: Compass,
  },
  {
    title: "Statement of Purpose Review",
    prompt: "How should I structure a winning Statement of Purpose for top universities?",
    icon: Pencil,
  },
  {
    title: "High Acceptance Programs",
    prompt: "Recommend high-acceptance scholarships in Canada, Germany, or the UK",
    icon: Zap,
  },
  {
    title: "Academic Background Audit",
    prompt: "Evaluate my field of study and GPA, and suggest target programs and deadline strategies",
    icon: BrainCircuit,
  },
];

function AiThinkingIndicator() {
  return (
    <div role="status" className="flex items-center gap-3 py-1 text-[15px] text-muted-foreground">
      <span className="flex gap-1" aria-hidden>
        {[0, 150, 300].map((delay) => (
          <span key={delay} className="size-1.5 animate-pulse rounded-full bg-primary" style={{ animationDelay: `${delay}ms` }} />
        ))}
      </span>
      Checking the catalogue…
    </div>
  );
}


export function AiSection() {
  const { me } = useAuth();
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
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);

  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string>(() => `session_${Date.now()}`);
  const [editingTitleId, setEditingTitleId] = useState<string | null>(null);
  const [editingTitleText, setEditingTitleText] = useState("");

  const scrollRef = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController | null>(null);

  const [dailyCount, setDailyCount] = useState<number>(0);

  const entitlements = me?.features;
  const historyLimit = entitlements?.chatHistoryLimit ?? 4;
  const chatPerDay = entitlements?.chatPerDay ?? 15;
  // Attaching a CV: gone when the plan lacks it and the admin set it to hide, otherwise it asks to upgrade.
  const cv = useHelp("resumeChat");
  const cvAction = useHelpAction("resumeChat", "attach a CV");

  const isDailyLimitReached = chatPerDay < 10000 && dailyCount >= chatPerDay;
  const isHistoryLimitReached = historyLimit < 10000 && sessions.length >= historyLimit;

  // Load and sync daily chat count from localStorage
  useEffect(() => {
    try {
      const todayStr = new Date().toISOString().slice(0, 10);
      const raw = localStorage.getItem("finders_ai_daily_usage_v1");
      if (raw) {
        const parsed = JSON.parse(raw) as { date: string; count: number };
        if (parsed.date === todayStr) {
          setDailyCount(parsed.count);
        } else {
          localStorage.setItem("finders_ai_daily_usage_v1", JSON.stringify({ date: todayStr, count: 0 }));
          setDailyCount(0);
        }
      } else {
        localStorage.setItem("finders_ai_daily_usage_v1", JSON.stringify({ date: todayStr, count: 0 }));
        setDailyCount(0);
      }
    } catch {
      /* ignore */
    }
  }, []);

  function incrementDailyCount() {
    try {
      const todayStr = new Date().toISOString().slice(0, 10);
      const nextCount = dailyCount + 1;
      setDailyCount(nextCount);
      localStorage.setItem("finders_ai_daily_usage_v1", JSON.stringify({ date: todayStr, count: nextCount }));
    } catch {
      /* ignore */
    }
  }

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
    const firstUserMsg = messages.find((m) => m.role === "user")?.content ?? "New chat";
    const title = firstUserMsg.length > 35 ? `${firstUserMsg.slice(0, 35)}…` : firstUserMsg;

    setSessions((prev) => {
      const existingIdx = prev.findIndex((s) => s.id === currentSessionId);
      const updatedSession: ChatSession = {
        id: currentSessionId,
        title: existingIdx >= 0 && prev[existingIdx].title !== "New chat" ? prev[existingIdx].title : title,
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
    if (isHistoryLimitReached && sessions.length >= historyLimit) {
      toast.error(`You have ${sessions.length} of ${historyLimit} saved chats. Delete one or upgrade to start another.`);
      return;
    }
    setCurrentSessionId(`session_${Date.now()}`);
    setMessages([]);
    setResume("");
    setResumeName("");
    setResumeFileUrl("");
    setResumeBase64("");
    setResumeMimeType("");
    setMobileHistoryOpen(false);
      }

  function loadSession(s: ChatSession) {
    setCurrentSessionId(s.id);
    setMessages(s.messages);
    setMobileHistoryOpen(false);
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
    toast.success("Chats cleared");
  }

  function saveRenameSession(id: string) {
    if (!editingTitleText.trim()) return;
    setSessions((prev) => {
      const next = prev.map((s) => (s.id === id ? { ...s, title: editingTitleText.trim() } : s));
      try {
        localStorage.setItem("finders_chat_sessions_v1", JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
    setEditingTitleId(null);
  }

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, busy]);

  async function send(raw: string) {
    if (isDailyLimitReached) {
      toast.error(`Daily limit reached (${dailyCount}/${chatPerDay}). Upgrade your plan to ask more today.`);
      return;
    }
    incrementDailyCount();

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
            const json = JSON.parse(data) as { source?: "own" | "app"; choices?: Array<{ delta?: { content?: string } }> };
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

  async function onFile(file: File) {
    if (!cv.allowed) return cvAction(() => {});
    if (file.size > 5_242_880) {
      toast.error("File size must be under 5MB");
      return;
    }
    try {
      const mime = file.type || (file.name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "text/plain");
      setResumeName(file.name);
      setResumeMimeType(mime);
      setResumeFileUrl(URL.createObjectURL(file));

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
        extractedText = `Attached File: ${file.name}`;
      }

      setResume(extractedText.slice(0, 12000));
      toast.success(`Attached "${file.name}" as guide document!`);
    } catch {
      toast.error("Failed to read attached document.");
    }
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
        <p className={isDailyLimitReached ? "font-medium text-urgent" : "text-muted-foreground"}>
          Questions today:{" "}
          <span className="font-medium text-foreground tabular-nums">
            {dailyCount} of {chatPerDay >= 10000 ? "unlimited" : chatPerDay}
          </span>
        </p>
        <p className={isHistoryLimitReached ? "font-medium text-urgent" : "text-muted-foreground"}>
          Saved chats:{" "}
          <span className="font-medium text-foreground tabular-nums">
            {sessions.length} of {historyLimit >= 10000 ? "unlimited" : historyLimit}
          </span>
        </p>
        {billingSource === "own" && <p className="text-muted-foreground">Using your OpenRouter key</p>}
        <div className="ml-auto flex items-center gap-2">
            <div className="contents">
            {/* Mobile History Toggle Button */}
            <Button
              onClick={() => setMobileHistoryOpen((v) => !v)}
              variant="outline"
              size="sm"
              className="lg:hidden"
            >
              <History className="size-4" /> Chats ({sessions.length})
            </Button>

            {(isDailyLimitReached || isHistoryLimitReached) && (
              <ButtonLink href="/pricing" size="sm" variant="outline" className="hidden sm:inline-flex">
                Upgrade plan
              </ButtonLink>
            )}
            </div>
        </div>
      </div>

      {/* MOBILE SESSIONS DRAWER POPUP */}
      <AnimatePresence>
        {mobileHistoryOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden overflow-hidden rounded-2xl border border-border/80 bg-card p-4 space-y-3"
          >
            <div className="flex items-center justify-between border-b border-border/40 pb-2">
              <span className="text-[13px] font-semibold text-foreground">Saved chats ({sessions.length}/{historyLimit >= 10000 ? "∞" : historyLimit})</span>
              <Button onClick={startNewChat} size="sm" className="h-9 text-[13px] px-3">
                <Plus className="mr-1 size-3.5" /> New chat
              </Button>
            </div>
            {sessions.length === 0 ? (
              <p className="py-4 text-center text-[13px] text-muted-foreground">No saved chats yet.</p>
            ) : (
              <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                {sessions.map((s) => (
                  <div
                    key={s.id}
                    onClick={() => loadSession(s)}
                    className={cn(
                      "flex items-center justify-between rounded-xl p-2.5 text-[13px] font-medium cursor-pointer transition-colors border",
                      s.id === currentSessionId ? "bg-primary-soft border-primary-border font-semibold text-foreground" : "border-border/40 hover:bg-muted"
                    )}
                  >
                    <span className="truncate flex-1 pr-2">{s.title}</span>
                    <button onClick={(e) => deleteSession(s.id, e)} className="text-muted-foreground hover:text-destructive p-1">
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* MAIN DUAL WORKSPACE LAYOUT */}
      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)] items-start">

        {/* DESKTOP SIDEBAR - SESSIONS MANAGER */}
        <div className="hidden lg:flex flex-col rounded-xl border border-border bg-card overflow-hidden h-[calc(100dvh-var(--nav-h)-12rem)] min-h-[520px]">
          <div className="p-4 border-b border-border/50 flex items-center justify-between bg-muted/30">
            <div className="flex items-center gap-2">
              <History className="size-4 text-primary" />
              <h4 className="text-sm font-semibold text-foreground">Saved chats</h4>
            </div>
            <span className="text-xs font-semibold text-muted-foreground">
              {sessions.length}/{historyLimit >= 10000 ? "∞" : historyLimit}
            </span>
          </div>

          <div className="p-3 border-b border-border/40">
            <Button
              onClick={startNewChat}
              className="w-full h-10 gap-2 text-[13px]"
            >
              <Plus className="size-4" /> New chat
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-1.5 no-scrollbar">
            {sessions.length === 0 ? (
              <div className="py-14 text-center text-[13px] text-muted-foreground px-4">
                <MessageSquare className="size-8 mx-auto mb-2 opacity-30 text-primary" />
                <p className="font-semibold text-foreground">No saved chats</p>
                <p className="mt-1">Your chats are saved here automatically.</p>
              </div>
            ) : (
              sessions.map((s) => {
                const isActive = s.id === currentSessionId;
                const isEditingThis = editingTitleId === s.id;

                return (
                  <div
                    key={s.id}
                    onClick={() => loadSession(s)}
                    className={cn(
                      "group relative flex flex-col rounded-2xl p-3 text-[13px] cursor-pointer transition-colors border",
                      isActive
                        ? "bg-primary-soft border-primary-border text-foreground font-semibold"
                        : "border-transparent hover:bg-muted/60 text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      {isEditingThis ? (
                        <input
                          type="text"
                          value={editingTitleText}
                          onChange={(e) => setEditingTitleText(e.target.value)}
                          onBlur={() => saveRenameSession(s.id)}
                          onKeyDown={(e) => e.key === "Enter" && saveRenameSession(s.id)}
                          autoFocus
                          className="w-full rounded-lg bg-background px-2 py-1 text-[13px] text-foreground outline-none border border-primary"
                        />
                      ) : (
                        <span className={cn("truncate font-semibold text-[13px] flex-1", isActive ? "text-primary" : "text-foreground")}>
                          {s.title}
                        </span>
                      )}

                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingTitleId(s.id);
                            setEditingTitleText(s.title);
                          }}
                          title="Rename"
                          className="p-1 hover:text-primary transition-colors cursor-pointer"
                        >
                          <Pencil className="size-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => deleteSession(s.id, e)}
                          title="Delete"
                          className="p-1 hover:text-destructive transition-colors cursor-pointer"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground font-medium">
                      <span>{new Date(s.createdAt).toLocaleDateString([], { month: "short", day: "numeric" })}</span>
                      <span>{s.messages.length} msgs</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {sessions.length > 0 && (
            <div className="p-3 border-t border-border/40 text-center">
              <button
                type="button"
                onClick={clearAllHistory}
                className="text-[13px] font-semibold text-destructive hover:underline cursor-pointer"
              >
                Clear all history
              </button>
            </div>
          )}
        </div>

        {/* RIGHT CHAT WORKSPACE */}
        <div className="flex flex-col rounded-xl border border-border bg-card overflow-hidden h-[calc(100dvh-var(--nav-h)-12rem)] min-h-[520px]">
          
          {/* Messages Scroll Box */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 sm:space-y-6">
            {messages.length === 0 ? (
              <div className="py-6 sm:py-10 max-w-xl mx-auto text-center space-y-6">
                <div>
                  <h3 className="text-xl sm:text-2xl font-semibold text-foreground">What can I help you find?</h3>
                  <p className="mt-2 text-[13px] sm:text-sm text-muted-foreground leading-relaxed">
                    Ask about a country, a field, or a specific award. Answers link back to listings in the catalogue.
                  </p>
                </div>

                <div className="grid gap-2.5 sm:gap-3 text-left pt-2">
                  <p className="text-xs font-semibold text-muted-foreground ml-1">Try one of these</p>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {STARTER_PROMPTS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.title}
                          onClick={() => void send(item.prompt)}
                          className="group flex flex-col justify-between rounded-2xl border border-border/60 bg-background p-3.5 text-left transition-colors duration-200 hover:border-primary-border hover:bg-primary-soft cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[13px] font-semibold text-primary flex items-center gap-1.5">
                              <Icon className="size-3.5" /> {item.title}
                            </span>
                            <ChevronRight className="size-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-hover:text-primary" />
                          </div>
                          <p className="mt-1 text-[13px] text-muted-foreground line-clamp-2">{item.prompt}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((m, i) => {
                const isThinking = busy && i === messages.length - 1 && !m.content;
                if (isThinking) {
                  return <AiThinkingIndicator key={i} />;
                }

                return (
                  <div
                    key={i}
                    className={cn(
                      "flex gap-3 sm:gap-4 transition-colors duration-200",
                      m.role === "user" ? "flex-row-reverse" : "flex-row"
                    )}
                  >
                    {/* Avatar */}
                    <div
                      className={cn(
                        "grid size-8 sm:size-10 shrink-0 place-items-center rounded-2xl text-[13px] sm:text-sm font-semibold",
                        m.role === "user"
                          ? "bg-primary text-primary-foreground"
                          : "bg-primary-soft text-primary"
                      )}
                    >
                      {m.role === "user" ? (me?.profile?.full_name?.[0] || "U") : <Bot className="size-4 sm:size-5" />}
                    </div>

                    {/* Bubble */}
                    <div
                      className={cn(
                        "relative max-w-[85%] sm:max-w-2xl lg:max-w-3xl rounded-2xl p-4 sm:p-5 border text-[13px] sm:text-sm leading-relaxed",
                        m.role === "user"
                          ? "bg-primary-soft border-primary-border text-foreground rounded-tr-none"
                          : "bg-card border-border/60 text-foreground rounded-tl-none"
                      )}
                    >
                      {m.fileName && (
                        <div className="mb-2.5 flex items-center gap-2 rounded-xl bg-primary-soft px-3 py-1 text-[13px] font-semibold text-primary w-fit">
                          <FileText className="size-3.5" />
                          {m.fileUrl ? <a href={m.fileUrl} target="_blank" rel="noreferrer" className="max-w-[180px] truncate underline-offset-4 hover:underline">{m.fileName}</a> : <span className="truncate max-w-[180px]">{m.fileName}</span>}
                        </div>
                      )}

                      {m.role === "assistant" ? (
                        <AssistantMessageContent content={m.content} onNavigate={(href) => window.location.href = href} />
                      ) : (
                        <p className="whitespace-pre-wrap font-medium">{m.content}</p>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Bottom Mobile-Friendly Form */}
          <div className="p-3 sm:p-4 border-t border-border/50 bg-muted/20">
            <div className="max-w-4xl mx-auto space-y-2">

              {/* Attached file chip preview above input box if file is selected */}
              <AnimatePresence>
                {resumeName && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    className="inline-flex items-center gap-2 rounded-xl bg-primary-soft px-3 py-1.5 text-[13px] font-semibold text-primary"
                  >
                    <FileText className="size-3.5 shrink-0" />
                    <span className="truncate max-w-[220px] sm:max-w-xs">{resumeName}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setResume("");
                        setResumeName("");
                        setResumeFileUrl("");
                        setResumeBase64("");
                        setResumeMimeType("");
                        toast.info("Removed attached file");
                      }}
                      className="ml-1 p-0.5 rounded-md hover:bg-primary-muted text-primary/80 hover:text-primary transition-colors cursor-pointer"
                      title="Remove file"
                    >
                      <X className="size-3.5" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Daily Limit Reached Upgrade Alert */}
              {isDailyLimitReached && (
                <div className="rounded-2xl border border-primary-border bg-card p-3.5 text-[13px] text-foreground font-medium">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2">
                      <Crown className="size-4 text-primary shrink-0" />
                      <span>
                        You&apos;ve used your daily limit of <strong>{chatPerDay} AI questions</strong> on the <strong>{me?.plan ?? "free"}</strong> plan. Upgrade to ask more questions today!
                      </span>
                    </div>
                    <Link href="/pricing" className="shrink-0">
                      <Button size="sm" className="h-9 text-[13px] px-3">
                        Upgrade Plan
                      </Button>
                    </Link>
                  </div>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (input.trim() && !busy && !isDailyLimitReached) send(input.trim());
                }}
                className="flex items-end gap-2 sm:gap-3"
              >
                <div className="relative min-w-0 flex-1">
                  {/* Attach File Button Inside Input Box */}
                  {!cv.hidden && <label
                    title="Attach document or resume (PDF, TXT, DOC)"
                    onClick={(e) => { if (!cv.allowed) { e.preventDefault(); cvAction(() => {}); } }}
                    className={cn(
                      "absolute bottom-2 left-2 z-10 flex size-8 sm:bottom-2.5 sm:left-2.5 sm:size-9 items-center justify-center rounded-xl transition-colors cursor-pointer",
                      resumeName
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <Paperclip className="size-4" />
                    <input
                      type="file"
                      accept=".pdf,.txt,.doc,.docx"
                      className="hidden"
                      onChange={(e) => e.target.files?.[0] && void onFile(e.target.files[0])}
                    />
                  </label>}

                  <MessageField
                    aria-label="Ask the advisor"
                    value={input}
                    onValue={setInput}
                    onSend={() => { if (input.trim() && !busy && !isDailyLimitReached) void send(input.trim()); }}
                    placeholder={
                      isDailyLimitReached
                        ? `Daily limit reached (${dailyCount}/${chatPerDay}). Upgrade your plan to ask more questions!`
                        : resumeName
                        ? `Ask a question about "${resumeName}"…`
                        : "Ask about scholarships, essay tips, or programs…"
                    }
                    disabled={isDailyLimitReached}
                    className="w-full py-[11px] pl-12 pr-4 sm:py-[15px] sm:pl-14 sm:pr-5"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={busy || !input.trim() || isDailyLimitReached}
                  size="lg"
                  className="h-12 sm:h-14 px-5 sm:px-8 shrink-0 text-[13px] sm:text-sm"
                >
                  <Send className="mr-1.5 size-4" />
                  <span className="hidden sm:inline">Send</span>
                </Button>
              </form>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
