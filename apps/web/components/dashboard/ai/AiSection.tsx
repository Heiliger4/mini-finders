"use client";

import { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  Paperclip,
  Send,
  Plus,
  History,
  Trash2,
  Copy,
  Check,
  ExternalLink,
  Pencil,
  CheckCircle2,
  FileText,
  Bot,
  BrainCircuit,
  MessageSquare,
  Crown,
  X,
  ChevronRight,
  Zap,
  SlidersHorizontal,
  Compass,
  CornerDownLeft,
} from "lucide-react";
import { AnimatePresence, m as motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Button } from "@/components/ui/button";
import { sessionId } from "@/lib/api";
import { useAuth } from "@/components/providers/auth-provider";
import { toast } from "sonner";
import { cn } from "@/lib/cn";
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
  const [stepIndex, setStepIndex] = useState(0);

  const STAGES = [
    { title: "Analyzing student profile & filters", subtext: "Matching GPA, level & country…", progress: 25 },
    { title: "Querying live scholarships database", subtext: "Checking 2,500+ verified grants…", progress: 55 },
    { title: "Filtering eligibility & deadlines", subtext: "Grant amounts & requirements…", progress: 80 },
    { title: "Synthesizing AI guidance", subtext: "Formatting links & action steps…", progress: 96 },
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setStepIndex((prev) => (prev + 1) % STAGES.length);
    }, 1200);
    return () => clearInterval(timer);
  }, []);

  const currentStage = STAGES[stepIndex];

  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.96 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="relative overflow-hidden rounded-3xl border border-primary/30 bg-card/90 p-4 sm:p-5 shadow-2xl shadow-primary/10 backdrop-blur-2xl ring-1 ring-primary/20 max-w-2xl my-3"
    >
      {/* Background Animated Gradient Aura */}
      <div className="pointer-events-none absolute -inset-10 opacity-30 bg-[radial-gradient(circle_at_top_left,hsl(var(--primary)),transparent_70%)] animate-pulse" />

      {/* Header Bar */}
      <div className="relative z-10 mb-3 flex items-center justify-between border-b border-border/40 pb-3">
        <div className="flex items-center gap-3">
          <div className="relative flex size-9 items-center justify-center rounded-2xl border border-primary/30 bg-primary/15 text-primary shadow-xs shrink-0">
            <BrainCircuit className="size-4.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-xs font-black uppercase tracking-wider text-primary">
                AI INTELLIGENCE CORE
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[9px] font-extrabold text-primary border border-primary/25">
                <span className="size-1.5 rounded-full bg-primary animate-ping" />
                Live Stream
              </span>
            </div>
            <p className="text-[11px] font-medium text-muted-foreground">Synthesizing personalized academic strategy...</p>
          </div>
        </div>

        {/* Wave Animation */}
        <div className="flex items-end gap-1 h-4 px-1">
          <span className="w-1 bg-primary/70 rounded-full animate-bounce h-2" style={{ animationDelay: "0ms" }} />
          <span className="w-1 bg-primary/90 rounded-full animate-bounce h-4" style={{ animationDelay: "150ms" }} />
          <span className="w-1 bg-primary rounded-full animate-bounce h-3" style={{ animationDelay: "300ms" }} />
          <span className="w-1 bg-primary/80 rounded-full animate-bounce h-2" style={{ animationDelay: "450ms" }} />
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
                "flex items-center justify-between rounded-xl px-3 py-1.5 text-xs transition-all duration-300",
                isActive
                  ? "bg-primary/15 border border-primary/30 text-foreground font-semibold shadow-sm backdrop-blur-md"
                  : isDone
                  ? "text-muted-foreground/80"
                  : "opacity-40 text-muted-foreground"
              )}
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                {isDone ? (
                  <div className="grid size-4.5 shrink-0 place-items-center rounded-full bg-primary/20 text-primary">
                    <CheckCircle2 className="size-3.5 text-primary" />
                  </div>
                ) : isActive ? (
                  <div className="grid size-4.5 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground font-black text-[10px] shadow-sm animate-pulse">
                    {idx + 1}
                  </div>
                ) : (
                  <div className="grid size-4.5 shrink-0 place-items-center rounded-full border border-border/80 text-[10px] font-bold text-muted-foreground">
                    {idx + 1}
                  </div>
                )}

                <div className="truncate min-w-0 flex-1">
                  <p className={cn("truncate text-[11px] sm:text-xs font-medium leading-tight", isActive && "font-bold text-primary")}>
                    {s.title}
                  </p>
                </div>
              </div>

              {isActive && (
                <span className="ml-2 text-[10px] sm:text-[11px] font-medium text-primary/90 italic truncate">
                  {s.subtext}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Progress Bar */}
      <div className="relative z-10 mt-3 space-y-1">
        <div className="relative h-2 w-full overflow-hidden rounded-full bg-muted/80 border border-border/40">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-primary via-indigo-500 to-sky-400 shadow-sm"
            initial={{ width: "15%" }}
            animate={{ width: `${currentStage.progress}%` }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />
        </div>
      </div>
    </motion.div>
  );
}

function AssistantMessageContent({ content, onNavigate }: { content: string; onNavigate: (href: string) => void }) {
  const [copied, setCopied] = useState(false);

  function copyText() {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(content);
      setCopied(true);
      toast.success("Copied response to clipboard!");
      setTimeout(() => setCopied(false), 3000);
    }
  }

  return (
    <div className="group/msg relative">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="mt-5 mb-3 font-display text-lg sm:text-xl font-extrabold tracking-tight text-foreground border-b border-border/50 pb-2 flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-primary" />
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="mt-4 mb-2.5 font-display text-base sm:text-lg font-extrabold tracking-tight text-foreground border-b border-border/40 pb-1.5 flex items-center gap-2">
              <span className="size-2 rounded-full bg-primary" />
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="mt-3.5 mb-2 font-display text-sm sm:text-base font-bold text-foreground">
              {children}
            </h3>
          ),
          p: ({ children }) => <p className="my-2 leading-relaxed text-foreground/90 text-xs sm:text-sm md:text-base">{children}</p>,
          strong: ({ children }) => (
            <strong className="rounded bg-primary/10 px-1.5 py-0.5 font-bold text-primary dark:bg-primary/20">
              {children}
            </strong>
          ),
          ul: ({ children }) => <ul className="my-3 space-y-2 pl-1 list-none">{children}</ul>,
          ol: ({ children }) => <ol className="my-3 space-y-2 pl-4 list-decimal text-foreground font-medium text-xs sm:text-sm md:text-base">{children}</ol>,
          li: ({ children }) => (
            <li className="flex items-start gap-2.5 text-xs sm:text-sm md:text-base font-medium text-foreground/90 leading-relaxed">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
              <div className="flex-1">{children}</div>
            </li>
          ),
          code: ({ children }) => (
            <code className="rounded border border-border/50 bg-muted/80 px-2 py-0.5 font-mono text-xs font-semibold text-primary break-all">
              {children}
            </code>
          ),
          blockquote: ({ children }) => (
            <blockquote className="my-3.5 rounded-r-2xl border-l-4 border-primary bg-primary/5 p-3.5 sm:p-4 italic text-xs sm:text-sm text-foreground/80 shadow-sm">
              {children}
            </blockquote>
          ),
          table: ({ children }) => (
            <div className="my-4 overflow-x-auto rounded-2xl border border-border/50 shadow-sm">
              <table className="w-full text-left text-xs sm:text-sm">{children}</table>
            </div>
          ),
          th: ({ children }) => (
            <th className="border-b border-border/60 bg-muted/80 p-2.5 sm:p-3 font-bold text-foreground">{children}</th>
          ),
          td: ({ children }) => <td className="border-b border-border/30 p-2.5 sm:p-3 text-muted-foreground">{children}</td>,
          a: ({ href, children }) => {
            const isInternal = href?.startsWith("/");
            return (
              <a
                href={href}
                onClick={(e) => {
                  if (isInternal && href) {
                    e.preventDefault();
                    onNavigate(href);
                  }
                }}
                className="inline-flex items-center gap-1 font-bold text-primary underline underline-offset-2 transition-colors hover:text-primary/80 cursor-pointer"
              >
                <span>{children}</span>
                {!isInternal && <ExternalLink className="size-3.5" />}
              </a>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>

      {content && (
        <button
          onClick={copyText}
          title="Copy response"
          className="absolute right-1 top-1 opacity-0 group-hover/msg:opacity-100 rounded-xl bg-background/80 p-2 text-muted-foreground transition-all hover:bg-muted hover:text-foreground cursor-pointer shadow-sm border border-border/60"
        >
          {copied ? <Check className="size-3.5 text-primary" /> : <Copy className="size-3.5" />}
        </button>
      )}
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
  const resumeUnlocked = entitlements?.resumeChat ?? false;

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
    const firstUserMsg = messages.find((m) => m.role === "user")?.content ?? "New Advisor Session";
    const title = firstUserMsg.length > 35 ? `${firstUserMsg.slice(0, 35)}…` : firstUserMsg;

    setSessions((prev) => {
      const existingIdx = prev.findIndex((s) => s.id === currentSessionId);
      const updatedSession: ChatSession = {
        id: currentSessionId,
        title: existingIdx >= 0 && prev[existingIdx].title !== "New Advisor Session" ? prev[existingIdx].title : title,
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
      toast.error(`History limit reached (${sessions.length}/${historyLimit}). Delete an old session or upgrade your plan to save more!`);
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
    toast.success("Started new advisor session!");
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
    toast.success("Cleared all saved advisor sessions!");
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

  async function send(text: string) {
    if (isDailyLimitReached) {
      toast.error(`Daily limit reached (${dailyCount}/${chatPerDay}). Upgrade your plan to ask more questions today!`);
      return;
    }
    incrementDailyCount();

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
          : err instanceof Error
          ? err.message
          : "The advisor is unavailable right now. Try again in a moment.";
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
      {/* HEADER BANNER */}
      <div className="relative overflow-hidden rounded-3xl border border-border/80 bg-card p-5 sm:p-6 shadow-sm">
        <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="grid size-11 shrink-0 place-items-center rounded-2xl border border-primary/30 bg-primary/10 text-primary shadow-xs">
              <BrainCircuit className="size-5 text-primary" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-xl font-extrabold text-foreground">AI Companion & Advisor</h3>
                <span className="rounded-full border border-primary/30 bg-primary/15 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-primary shadow-xs">
                  {me?.plan ?? "free"} tier
                </span>
                <span className="rounded-full border border-border/70 bg-muted/60 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-foreground shadow-xs">
                  {billingSource === "own" ? "Your OpenRouter key" : "Finders AI"}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1 max-w-xl leading-relaxed">
                Academic research assistant. Matches live scholarships, reviews essays, and analyzes CVs.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs">
            <div className={cn(
              "flex items-center gap-2 rounded-2xl border px-3.5 py-2 font-medium backdrop-blur-md shadow-xs",
              isDailyLimitReached ? "border-amber-500/50 bg-amber-500/10 text-amber-500 font-bold" : "border-border/60 bg-card/80"
            )}>
              <Bot className="size-4 text-primary shrink-0" />
              <span>Daily Limit: <strong>{dailyCount} / {chatPerDay >= 10000 ? "Unlimited" : chatPerDay}</strong></span>
            </div>
            <div className={cn(
              "flex items-center gap-2 rounded-2xl border px-3.5 py-2 font-medium backdrop-blur-md shadow-xs",
              isHistoryLimitReached ? "border-amber-500/50 bg-amber-500/10 text-amber-500 font-bold" : "border-border/60 bg-card/80"
            )}>
              <History className="size-4 text-primary shrink-0" />
              <span>Saved History: <strong>{sessions.length} / {historyLimit >= 10000 ? "Unlimited" : historyLimit}</strong></span>
            </div>

            {/* Mobile History Toggle Button */}
            <Button
              onClick={() => setMobileHistoryOpen((v) => !v)}
              variant="outline"
              size="sm"
              className="lg:hidden h-9 rounded-2xl border-primary/30 bg-primary/10 text-xs font-bold text-primary hover:bg-primary/20"
            >
              <History className="mr-1.5 size-3.5" /> Sessions ({sessions.length})
            </Button>

            {(historyLimit < 100 || chatPerDay < 100) && (
              <Link href="/pricing" className="hidden sm:inline-block">
                <Button size="sm" variant="outline" className="h-9 rounded-2xl border-primary/40 bg-primary/10 text-xs font-bold text-primary hover:bg-primary/20">
                  <Crown className="mr-1.5 size-3.5" /> Upgrade Plan
                </Button>
              </Link>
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
            className="lg:hidden overflow-hidden rounded-3xl border border-border/80 bg-card p-4 shadow-xl space-y-3"
          >
            <div className="flex items-center justify-between border-b border-border/40 pb-2">
              <span className="text-xs font-bold text-foreground">Saved Sessions ({sessions.length}/{historyLimit >= 10000 ? "∞" : historyLimit})</span>
              <Button onClick={startNewChat} size="sm" className="h-8 rounded-xl text-xs font-bold px-3">
                <Plus className="mr-1 size-3.5" /> New Session
              </Button>
            </div>
            {sessions.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted-foreground">No saved chat sessions yet.</p>
            ) : (
              <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                {sessions.map((s) => (
                  <div
                    key={s.id}
                    onClick={() => loadSession(s)}
                    className={cn(
                      "flex items-center justify-between rounded-xl p-2.5 text-xs font-medium cursor-pointer transition-all border",
                      s.id === currentSessionId ? "bg-primary/15 border-primary/40 font-bold text-foreground" : "border-border/40 hover:bg-muted"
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
      <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)] items-start">

        {/* DESKTOP SIDEBAR - SESSIONS MANAGER */}
        <div className="hidden lg:flex flex-col rounded-3xl border border-border/60 bg-card/60 backdrop-blur-xl shadow-xl overflow-hidden h-[720px]">
          <div className="p-4 border-b border-border/50 flex items-center justify-between bg-muted/30">
            <div className="flex items-center gap-2">
              <History className="size-4 text-primary" />
              <h4 className="font-display text-sm font-bold text-foreground">Saved Sessions</h4>
            </div>
            <span className="text-[11px] font-bold text-muted-foreground">
              {sessions.length}/{historyLimit >= 10000 ? "∞" : historyLimit}
            </span>
          </div>

          <div className="p-3 border-b border-border/40">
            <Button
              onClick={startNewChat}
              className="w-full h-11 rounded-2xl gap-2 font-bold shadow-md shadow-primary/20 transition-transform active:scale-95 text-xs cursor-pointer"
            >
              <Plus className="size-4" /> New Advisor Session
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-1.5 no-scrollbar">
            {sessions.length === 0 ? (
              <div className="py-14 text-center text-xs text-muted-foreground px-4">
                <MessageSquare className="size-8 mx-auto mb-2 opacity-30 text-primary" />
                <p className="font-semibold text-foreground">No saved sessions</p>
                <p className="mt-1">Conversations are auto-saved up to your plan limit ({historyLimit}).</p>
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
                      "group relative flex flex-col rounded-2xl p-3 text-xs cursor-pointer transition-all border",
                      isActive
                        ? "bg-primary/10 border-primary/40 text-foreground font-semibold shadow-sm"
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
                          className="w-full rounded-lg bg-background px-2 py-1 text-xs text-foreground outline-none border border-primary"
                        />
                      ) : (
                        <span className={cn("truncate font-bold text-xs flex-1", isActive ? "text-primary" : "text-foreground")}>
                          {s.title}
                        </span>
                      )}

                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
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

                    <div className="mt-2 flex items-center justify-between text-[10px] text-muted-foreground font-medium">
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
                className="text-xs font-semibold text-destructive hover:underline cursor-pointer"
              >
                Clear all history
              </button>
            </div>
          )}
        </div>

        {/* RIGHT CHAT WORKSPACE */}
        <div className="flex flex-col rounded-3xl border border-border/60 bg-card/60 backdrop-blur-xl shadow-xl overflow-hidden h-[560px] sm:h-[650px] lg:h-[720px]">
          
          {/* Top Bar */}
          <div className="p-3.5 sm:p-4 border-b border-border/50 flex flex-wrap items-center justify-between gap-2.5 bg-muted/30">
            <div className="flex items-center gap-2.5">
              <span className="size-2.5 rounded-full bg-primary animate-pulse" />
              <div>
                <h4 className="font-display text-xs sm:text-sm font-bold text-foreground">Finders AI Workspace</h4>
                <p className="text-[10px] sm:text-[11px] text-muted-foreground font-medium truncate">Gemini Knowledge Base & Catalogue RAG</p>
              </div>
            </div>
          </div>

          {/* Messages Scroll Box */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 sm:space-y-6">
            {messages.length === 0 ? (
              <div className="py-6 sm:py-10 max-w-xl mx-auto text-center space-y-6">
                <div className="mx-auto flex size-14 sm:size-16 items-center justify-center rounded-3xl bg-primary/10 text-primary shadow-inner">
                  <BrainCircuit className="size-7 sm:size-8" />
                </div>
                <div>
                  <h3 className="font-display text-xl sm:text-2xl font-extrabold text-foreground">What scholarship goal can I help with?</h3>
                  <p className="mt-2 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    Ask questions in plain English. I filter live grants, check eligibility rules, and help you prepare winning applications.
                  </p>
                </div>

                <div className="grid gap-2.5 sm:gap-3 text-left pt-2">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground ml-1">Starter Prompt Ideas</p>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {STARTER_PROMPTS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.title}
                          onClick={() => void send(item.prompt)}
                          className="group flex flex-col justify-between rounded-2xl border border-border/60 bg-background/80 p-3.5 text-left transition-all duration-300 hover:border-primary/40 hover:bg-primary/5 active:scale-[0.98] cursor-pointer shadow-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-xs font-bold text-primary flex items-center gap-1.5">
                              <Icon className="size-3.5" /> {item.title}
                            </span>
                            <ChevronRight className="size-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-hover:text-primary" />
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{item.prompt}</p>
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
                      "flex gap-3 sm:gap-4 transition-all duration-200",
                      m.role === "user" ? "flex-row-reverse" : "flex-row"
                    )}
                  >
                    {/* Avatar */}
                    <div
                      className={cn(
                        "grid size-8 sm:size-10 shrink-0 place-items-center rounded-2xl shadow-sm text-xs sm:text-sm font-bold",
                        m.role === "user"
                          ? "bg-primary text-primary-foreground"
                          : "border border-primary/30 bg-primary/15 text-primary"
                      )}
                    >
                      {m.role === "user" ? (me?.profile?.full_name?.[0] || "U") : <Bot className="size-4 sm:size-5" />}
                    </div>

                    {/* Bubble */}
                    <div
                      className={cn(
                        "relative max-w-[85%] sm:max-w-2xl lg:max-w-3xl rounded-3xl p-4 sm:p-5 shadow-sm border text-xs sm:text-sm leading-relaxed",
                        m.role === "user"
                          ? "bg-primary/10 border-primary/20 text-foreground rounded-tr-none"
                          : "bg-card/90 border-border/60 text-foreground rounded-tl-none"
                      )}
                    >
                      {m.fileName && (
                        <div className="mb-2.5 flex items-center gap-2 rounded-xl bg-primary/10 border border-primary/20 px-3 py-1 text-xs font-bold text-primary w-fit">
                          <FileText className="size-3.5" />
                          <span className="truncate max-w-[180px]">{m.fileName}</span>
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
                    className="inline-flex items-center gap-2 rounded-xl bg-primary/15 border border-primary/30 px-3 py-1.5 text-xs font-bold text-primary shadow-xs"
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
                      className="ml-1 p-0.5 rounded-md hover:bg-primary/20 text-primary/80 hover:text-primary transition-colors cursor-pointer"
                      title="Remove file"
                    >
                      <X className="size-3.5" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Daily Limit Reached Upgrade Alert */}
              {isDailyLimitReached && (
                <div className="rounded-2xl border border-primary/30 bg-card p-3.5 text-xs text-foreground font-medium shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2">
                      <Crown className="size-4 text-primary shrink-0" />
                      <span>
                        You&apos;ve used your daily limit of <strong>{chatPerDay} AI questions</strong> on the <strong>{me?.plan ?? "free"}</strong> plan. Upgrade to ask more questions today!
                      </span>
                    </div>
                    <Link href="/pricing" className="shrink-0">
                      <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold h-8 text-xs px-3 rounded-xl cursor-pointer">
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
                className="flex items-center gap-2 sm:gap-3"
              >
                <div className="relative flex-1 flex items-center">
                  {/* Attach File Button Inside Input Box */}
                  <label
                    title="Attach document or resume (PDF, TXT, DOC)"
                    className={cn(
                      "absolute left-2 sm:left-2.5 z-10 flex size-8 sm:size-9 items-center justify-center rounded-xl transition-all cursor-pointer",
                      resumeName
                        ? "bg-primary text-primary-foreground shadow-sm"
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
                  </label>

                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={
                      isDailyLimitReached
                        ? `Daily limit reached (${dailyCount}/${chatPerDay}). Upgrade your plan to ask more questions!`
                        : busy
                        ? "Advisor is generating response..."
                        : resumeName
                        ? `Ask a question about "${resumeName}"…`
                        : "Ask about scholarships, essay tips, or programs…"
                    }
                    disabled={busy || isDailyLimitReached}
                    className="h-12 sm:h-14 w-full rounded-2xl border border-border/80 bg-background pl-11 sm:pl-13 pr-4 sm:pr-5 text-xs sm:text-sm text-foreground shadow-inner outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/20 placeholder:text-muted-foreground font-medium disabled:opacity-60"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={busy || !input.trim() || isDailyLimitReached}
                  size="lg"
                  className="h-12 sm:h-14 rounded-2xl px-5 sm:px-8 font-bold shadow-md shadow-primary/20 transition-transform active:scale-95 shrink-0 cursor-pointer text-xs sm:text-sm"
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
