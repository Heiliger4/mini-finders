"use client";

import { useLayoutEffect, useRef, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type Props = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "onChange" | "value"> & { value: string; onValue: (text: string) => void; onSend: () => void };

/** A message field that grows with its text, up to a third of the screen, and then scrolls. Enter sends, Shift and Enter starts a new line. */
export function MessageField({ value, onValue, onSend, className, ...props }: Props) {
  const field = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = field.current!;
    const fit = () => {
      const atEnd = el.selectionEnd === el.value.length;
      const top = el.scrollTop;
      el.style.height = "auto";
      el.style.height = `${Math.min(el.scrollHeight + el.offsetHeight - el.clientHeight, Math.max(120, window.innerHeight * 0.34))}px`;
      // Writing at the end keeps the newest line in view. Changing something higher up stays where it is.
      el.scrollTop = atEnd ? el.scrollHeight : top;
    };
    fit();
    let width = el.offsetWidth;
    const watch = new ResizeObserver(() => {
      if (el.offsetWidth === width) return;
      width = el.offsetWidth;
      fit();
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [value]);
  return (
    <textarea
      ref={field}
      rows={1}
      value={value}
      onChange={(e) => onValue(e.target.value)}
      onKeyDown={(e) => {
        if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
        e.preventDefault();
        onSend();
      }}
      className={cn("block min-w-0 resize-none overflow-y-auto rounded-xl border border-input bg-card text-[15px] leading-6 outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground focus:border-primary focus:ring-3 focus:ring-primary/15 disabled:opacity-60", className)}
      {...props}
    />
  );
}

/** Longer than this goes to the advisor as a text file. */
export const LONG_TEXT = 4000;
const FILE_TEXT = 60_000;

/** Splits what someone wrote into a message, and a file when it is too long to be one. */
export function asMessage(text: string): { content: string; file?: { name: string; text: string; url: string } } {
  if (text.length <= LONG_TEXT) return { content: text };
  return { content: `${text.slice(0, 280).trimEnd()}\u2026`, file: { name: "message.txt", text: text.slice(0, FILE_TEXT), url: URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" })) } };
}

/** What to tell someone when the answer did not come. */
export const chatError = (err: unknown) => (err instanceof TypeError ? "No connection, so this was not sent. Your text is back in the box. Try again in a moment." : err instanceof Error ? err.message : "The advisor is not available right now. Try again in a moment.");
