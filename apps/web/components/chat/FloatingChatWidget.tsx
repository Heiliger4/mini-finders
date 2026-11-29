"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  MessageCircle,
  Paperclip,
  Send,
  Sparkles,
  Bot,
  BrainCircuit,
  X,
  Maximize2,
  Minimize2,
  Minus,
  ChevronDown,
  ChevronsDown,
  PanelBottomClose,
  Copy,
  Check,
  ExternalLink,
  Pencil,
  Download,
  Plus,
  History,
  Trash2,
  CheckCircle2,
} from "lucide-react";
import { AnimatePresence, m as motion } from "framer-motion";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { sessionId } from "@/lib/api";
import { useAuth } from "@/components/providers/auth-provider";
import { toast } from "sonner";
import { cn } from "@/lib/cn";
import { showPlanLimit } from "@/components/billing/PlanLimitDialog";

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

const QUICK = [
  "What scholarships match my profile?",
  "Find fully funded scholarships",
  "Tips for scholarship applications",
];

function AiThinkingIndicator() {
  const [stepIndex, setStepIndex] = useState(0);

  const STAGES = [
    {
      title: "Analyzing academic profile",
      subtext: "GPA & location rules…",
      progress: 25,
    },
    {
      title: "Querying live catalogue",
      subtext: "2,500+ active grants…",
      progress: 55,
    },
    {
      title: "Filtering eligibility & deadlines",
      subtext: "Grant amounts & rules…",
      progress: 80,
    },
    {
      title: "Synthesizing AI guidance",
      subtext: "Formatting response…",
      progress: 96,
    },
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setStepIndex((prev) => (prev + 1) % STAGES.length);
    }, 1300);
    return () => clearInterval(timer);
  }, []);

  const currentStage = STAGES[stepIndex];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -12, scale: 0.97 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="relative overflow-hidden rounded-3xl border border-primary/30 bg-card/90 p-4 shadow-xl shadow-primary/10 backdrop-blur-xl ring-1 ring-primary/20 max-w-md my-2"
    >
      {/* Header Pill & Neural Frequency Bar */}
      <div className="relative z-10 mb-3 flex items-center justify-between border-b border-border/40 pb-2.5">
        <div className="flex items-center gap-2.5">
          <div className="relative flex size-8 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md shadow-primary/30 shrink-0">
            <Sparkles className="size-4 animate-spin" style={{ animationDuration: "3.5s" }} />
            <span className="particle-orbit" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-display text-[11px] font-black uppercase tracking-wider text-primary">
                AI INTELLIGENCE CORE
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[9px] font-bold text-primary border border-primary/25">
                <span className="size-1.5 rounded-full bg-primary animate-ping" />
                Live Stream
              </span>
            </div>
            <p className="text-[10px] font-medium text-muted-foreground">Processing live query...</p>
          </div>
        </div>

        {/* Dynamic Neural Equalizer Wave */}
        <div className="flex items-end gap-0.5 h-3.5 px-1">
          <span className="w-0.5 bg-primary/70 rounded-full animate-bounce h-2" style={{ animationDelay: "0ms" }} />
          <span className="w-0.5 bg-primary/90 rounded-full animate-bounce h-3.5" style={{ animationDelay: "150ms" }} />
          <span className="w-0.5 bg-primary rounded-full animate-bounce h-2.5" style={{ animationDelay: "300ms" }} />
          <span className="w-0.5 bg-primary/80 rounded-full animate-bounce h-2" style={{ animationDelay: "450ms" }} />
        </div>
      </div>

      {/* Step Tracker List */}
      <div className="relative z-10 space-y-1.5">
        {STAGES.map((s, idx) => {
          const isDone = idx < stepIndex;
          const isActive = idx === stepIndex;

          return (
            <div
              key={idx}
              className={cn(
                "flex items-center justify-between rounded-xl px-2.5 py-1.5 text-xs transition-all duration-300",
                isActive
                  ? "bg-primary/15 border border-primary/30 text-foreground font-semibold shadow-sm backdrop-blur-md"
                  : isDone
                  ? "text-muted-foreground/80"
                  : "opacity-40 text-muted-foreground"
              )}
            >
              <div className="flex items-center gap-2 min-w-0 flex-1">
                {isDone ? (
                  <div className="grid size-4.5 shrink-0 place-items-center rounded-full bg-primary/20 text-primary">
                    <CheckCircle2 className="size-3 text-primary" />
                  </div>
                ) : isActive ? (
                  <div className="grid size-4.5 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground font-black text-[9px] shadow-sm animate-pulse">
                    {idx + 1}
                  </div>
                ) : (
                  <div className="grid size-4.5 shrink-0 place-items-center rounded-full border border-border/80 text-[9px] font-bold text-muted-foreground">
                    {idx + 1}
                  </div>
                )}

                <div className="truncate min-w-0 flex-1">
                  <p className={cn("truncate text-[11px] font-medium leading-tight", isActive && "font-bold text-primary")}>
                    {s.title}
                  </p>
                </div>
              </div>

              {isActive && (
                <span className="ml-2 truncate text-[10px] font-medium text-primary/80 hidden sm:inline-block italic">
                  {s.subtext}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Progress Bar */}
      <div className="relative z-10 mt-3 space-y-1">
        <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-muted/80 border border-border/40">
          <motion.div
            className="h-full rounded-full bg-primary shadow-sm"
            initial={{ width: "15%" }}
            animate={{ width: `${currentStage.progress}%` }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />
        </div>
      </div>
    </motion.div>
  );
}


export function FloatingChatWidget() {
  const { me } = useAuth();
  const [open, setOpen] = useState(false);
  const [maximized, setMaximized] = useState(false);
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

  async function send(text: string) {
    const fileAttached = resumeName;
    const fileUrlAttached = resumeFileUrl;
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
          resumeText: resume || undefined,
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
          : err instanceof Error
          ? err.message
          : "The advisor is unavailable right now. Try again in a moment.";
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
    <div className="flex size-full flex-col overflow-hidden rounded-3xl border border-border/80 bg-card shadow-2xl backdrop-blur-2xl">
      {/* Header Bar */}
      <div className="relative flex items-center justify-between border-b border-border/60 bg-gradient-to-r from-primary/15 via-muted/30 to-transparent px-4 py-3 sm:px-5 sm:py-3.5 z-20">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground shadow-sm">
            <BrainCircuit className="size-4" />
          </span>
          <div>
            <p className="font-display text-sm font-bold leading-tight">Finders Advisor</p>
            <p className="text-[11px] font-medium text-muted-foreground">
              {billingSource === "own" ? "Using your OpenRouter key" : "Using Finders AI"}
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
            className="grid size-8 cursor-pointer place-items-center rounded-full text-muted-foreground transition-all hover:bg-muted hover:text-foreground hover:scale-105"
          >
            <Plus className="size-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            title="Saved chat history (Up to 7)"
            aria-label="Saved chat history"
            className={cn(
              "relative grid size-8 cursor-pointer place-items-center rounded-full transition-all hover:scale-105",
              showHistory
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <History className="size-4" />
            {sessions.length > 0 && (
              <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground border border-background shadow-sm">
                {sessions.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMaximized((v) => !v)}
            title={maximized ? "Minimize chat" : "Enlarge chat"}
            aria-label={maximized ? "Minimize chat" : "Enlarge chat"}
            className="grid size-8 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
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
              className="absolute right-4 top-14 z-30 w-72 rounded-2xl border border-border/80 bg-card/95 p-3 shadow-2xl backdrop-blur-xl"
            >
              <div className="mb-2 flex items-center justify-between border-b border-border/40 pb-2 px-1">
                <span className="text-xs font-bold text-foreground">Saved Chats (Max 7)</span>
                {sessions.length > 0 && (
                  <button
                    type="button"
                    onClick={clearAllHistory}
                    className="text-[11px] font-bold text-destructive hover:underline cursor-pointer"
                  >
                    Clear All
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
                          "group flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium cursor-pointer transition-all",
                          isActive
                            ? "bg-primary text-primary-foreground font-bold shadow-sm"
                            : "hover:bg-muted text-foreground"
                        )}
                      >
                        <div className="truncate min-w-0 pr-2">
                          <p className="truncate">{s.title}</p>
                          <p
                            className={cn(
                              "text-[10px]",
                              isActive ? "text-primary-foreground/80" : "text-muted-foreground"
                            )}
                          >
                            {new Date(s.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} •{" "}
                            {s.messages.length} msgs
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => deleteSession(s.id, e)}
                          title="Delete session"
                          className={cn(
                            "opacity-0 group-hover:opacity-100 p-1 transition-opacity cursor-pointer rounded",
                            isActive
                              ? "text-primary-foreground hover:bg-primary-foreground/20"
                              : "text-muted-foreground hover:text-destructive"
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
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Suggested questions
            </p>
            {QUICK.map((q) => (
              <button
                key={q}
                onClick={() => void send(q)}
                className="group flex w-full cursor-pointer items-center justify-between rounded-2xl border border-border/60 bg-muted/40 p-4 text-left text-xs font-semibold text-foreground transition-all duration-200 hover:border-primary/40 hover:bg-accent hover:text-primary active:scale-[0.98]"
              >
                <span>{q}</span>
                <Sparkles className="size-3.5 text-muted-foreground opacity-0 transition-all duration-200 group-hover:opacity-100 group-hover:text-primary" />
              </button>
            ))}
          </div>
        )}
        {messages.map((m, i) => {
          const isThinking = busy && i === messages.length - 1 && !m.content;
          if (isThinking) {
            return <AiThinkingIndicator key={i} />;
          }
          return (
            <div
              key={i}
              className={cn(
                "transition-all duration-200",
                m.role === "user" ? "ml-10 flex justify-end" : "mr-4"
              )}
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
                        className="rounded-lg bg-primary px-3.5 py-1.5 text-xs font-bold text-primary-foreground hover:bg-primary-hover transition-all cursor-pointer shadow-sm active:scale-95"
                      >
                        Save & Submit
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="group/user-msg relative max-w-[85%] overflow-hidden rounded-3xl rounded-tr-sm bg-primary px-4.5 py-3.5 text-primary-foreground shadow-md shadow-primary/15 border border-primary/20">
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
                        className="mb-2 flex max-w-full items-center gap-2 rounded-xl bg-primary-foreground/20 px-3 py-1.5 text-xs font-bold text-primary-foreground border border-primary-foreground/25 shadow-sm hover:bg-primary-foreground/30 transition-all cursor-pointer group/file"
                      >
                        <Paperclip className="size-3.5 shrink-0 group-hover/file:rotate-12 transition-transform" />
                        <span className="truncate min-w-0 flex-1 max-w-[160px] sm:max-w-[220px]">{m.fileName}</span>
                        <Download className="size-3.5 shrink-0 opacity-80 group-hover/file:opacity-100 group-hover/file:translate-y-0.5 transition-all" />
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
                        title="Edit prompt"
                        className="opacity-0 group-hover/user-msg:opacity-100 rounded-lg bg-primary-foreground/20 p-1.5 text-primary-foreground hover:bg-primary-foreground/30 transition-all cursor-pointer shrink-0 hover:scale-105"
                      >
                        <Pencil className="size-3.5" />
                      </button>
                    </div>
                  </div>
                )
              ) : (
                <div className="rounded-2xl border border-border/40 bg-muted/40 p-4 text-foreground shadow-sm backdrop-blur-md rounded-tl-xs">
                  <AssistantMessageContent content={m.content} onNavigate={handleNavigate} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Input Form Bar */}
      <form
        className="flex flex-col gap-2 border-t border-border/60 bg-card p-3.5 sm:p-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (input.trim()) void send(input.trim());
        }}
      >
        {resumeName && (
          <div className="flex items-center justify-between rounded-xl border border-primary/30 bg-primary/10 px-3.5 py-1.5 text-xs font-bold text-primary shadow-sm">
            <div className="flex items-center gap-2 truncate min-w-0">
              <Paperclip className="size-3.5 shrink-0 text-primary animate-pulse" />
              <span className="truncate">Attached document: <span className="font-extrabold text-foreground">{resumeName}</span></span>
            </div>
            <button
              type="button"
              onClick={() => {
                setResume("");
                setResumeName("");
              }}
              className="ml-2 text-muted-foreground hover:text-destructive transition-colors cursor-pointer shrink-0"
              title="Remove document"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}

        <div className="flex items-center gap-2">
          <label
            className={cn(
              "grid size-10 cursor-pointer place-items-center rounded-xl transition-colors shrink-0",
              resumeName
                ? "bg-primary/20 text-primary font-bold shadow-sm"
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

          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about scholarships, funding, or application tips…"
            className="h-11 flex-1 min-w-0 rounded-xl bg-muted/80 px-4 text-sm outline-none transition-all focus:bg-background focus:ring-2 focus:ring-primary/20"
          />
          <Button type="submit" size="icon" disabled={busy} className="size-11 shrink-0 rounded-xl cursor-pointer">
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
              className="absolute inset-0 bg-black/65 backdrop-blur-md"
              onClick={() => setMaximized(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", stiffness: 350, damping: 28 }}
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
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            className="fixed bottom-24 right-6 sm:bottom-28 sm:right-8 z-[65] h-[min(580px,75vh)] w-[min(420px,calc(100vw-2.5rem))]"
          >
            {renderChatBody()}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Permanently Anchored Bottom-Right Animated Toggle Button */}
      {!maximized && (
        <motion.button
          onClick={() => setOpen((v) => !v)}
          animate={{ y: [0, -4, 0] }}
          transition={{ repeat: Infinity, duration: 2.8, ease: "easeInOut" }}
          className="fixed bottom-6 right-6 sm:bottom-8 sm:right-8 z-[60] grid size-14 cursor-pointer place-items-center rounded-full bg-primary text-primary-foreground shadow-2xl shadow-primary/50 ring-4 ring-primary/20 transition-all hover:shadow-primary/70"
          aria-label="Open chat advisor"
          whileHover={{ scale: 1.12 }}
          whileTap={{ scale: 0.92 }}
        >
          {/* Continuous pulsing aura glow */}
          <span className="absolute -inset-1 rounded-full border-2 border-primary/40 animate-ping opacity-30 pointer-events-none" />
          {open ? (
            <PanelBottomClose className="relative z-10 size-6 text-primary-foreground transition-transform duration-300" />
          ) : (
            <BrainCircuit className="relative z-10 size-6.5 text-primary-foreground" />
          )}
        </motion.button>
      )}
    </>
  );
}
