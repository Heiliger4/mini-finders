"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy, ExternalLink } from "lucide-react";
import { toast } from "sonner";

// One assistant reply, rendered from markdown. It lives in its own file so the
// markdown renderer is downloaded only when a reply is shown, not with the
// chat launcher on every page.
export function AssistantMessageContent({ content, onNavigate }: { content: string; onNavigate: (href: string) => void }) {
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
            <h1 className="mt-4 mb-2 font-display text-lg font-extrabold tracking-tight text-foreground border-b border-border/50 pb-1.5 flex items-center gap-2">
              <span className="size-2 rounded-full bg-primary" />
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="mt-4 mb-2 font-display text-base font-extrabold tracking-tight text-foreground border-b border-border/40 pb-1 flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-primary" />
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="mt-3 mb-1.5 font-display text-sm font-bold text-foreground">
              {children}
            </h3>
          ),
          p: ({ children }) => <p className="my-1.5 leading-relaxed text-foreground/90">{children}</p>,
          strong: ({ children }) => (
            <strong className="rounded bg-primary/10 px-1.5 py-0.5 font-bold text-primary dark:bg-primary/20">
              {children}
            </strong>
          ),
          ul: ({ children }) => <ul className="my-2.5 space-y-2 pl-1 list-none">{children}</ul>,
          ol: ({ children }) => <ol className="my-2.5 space-y-2 pl-4 list-decimal text-foreground font-medium">{children}</ol>,
          li: ({ children }) => (
            <li className="flex items-start gap-2.5 text-xs sm:text-sm font-medium text-foreground/90 leading-relaxed">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
              <div className="flex-1">{children}</div>
            </li>
          ),
          code: ({ children }) => (
            <code className="rounded border border-border/50 bg-muted/80 px-1.5 py-0.5 font-mono text-xs font-semibold text-primary">
              {children}
            </code>
          ),
          blockquote: ({ children }) => (
            <blockquote className="my-3 rounded-r-2xl border-l-4 border-primary bg-primary/5 p-3.5 italic text-xs text-foreground/80 shadow-sm">
              {children}
            </blockquote>
          ),
          table: ({ children }) => (
            <div className="my-3 overflow-x-auto rounded-2xl border border-border/50 shadow-sm">
              <table className="w-full text-left text-xs">{children}</table>
            </div>
          ),
          th: ({ children }) => (
            <th className="border-b border-border/60 bg-muted/80 p-2.5 font-bold text-foreground">{children}</th>
          ),
          td: ({ children }) => <td className="border-b border-border/30 p-2.5 text-muted-foreground">{children}</td>,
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
                {!isInternal && <ExternalLink className="size-3" />}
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
          className="absolute right-1 top-1 opacity-0 group-hover/msg:opacity-100 rounded-lg bg-background/80 p-1.5 text-muted-foreground transition-all hover:bg-muted hover:text-foreground cursor-pointer shadow-sm"
        >
          {copied ? <Check className="size-3.5 text-primary" /> : <Copy className="size-3.5" />}
        </button>
      )}
    </div>
  );
}
