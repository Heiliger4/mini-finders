"use client";

import { useState, useRef } from "react";
import { Sparkles, SlidersHorizontal, Loader2, Check, Copy, Wand2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { toast } from "sonner";

export function EssayWritingBoard({
  value,
  onChange,
  hasAiAssistant = false,
  rules,
  onRulesChange,
  placeholder = "Write your essay, statement of purpose, or personal letter here...",
}: {
  value: string;
  onChange: (text: string) => void;
  hasAiAssistant?: boolean;
  rules?: string;
  onRulesChange?: (rules: string) => void;
  placeholder?: string;
}) {
  const [showRules, setShowRules] = useState(false);
  const [localRules, setLocalRules] = useState(rules || "");
  const [aiLoading, setAiLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const charCount = value.length;
  const wordCount = value.trim() ? value.trim().split(/\s+/).length : 0;

  function handleRulesSave() {
    if (onRulesChange) onRulesChange(localRules);
    toast.success("Side rules saved for AI assistance.");
  }

  async function runAiAssist(actionType: "rewrite_selection" | "apply_rules" | "polish" | "expand") {
    if (aiLoading) return;

    let targetText = value;
    let isSelectedOnly = false;
    let selStart = 0;
    let selEnd = 0;

    if (textareaRef.current) {
      selStart = textareaRef.current.selectionStart;
      selEnd = textareaRef.current.selectionEnd;
      if (selStart !== selEnd) {
        targetText = value.substring(selStart, selEnd);
        isSelectedOnly = true;
      }
    }

    if (!targetText.trim()) {
      toast.error("Please enter or select text for the AI assistant.");
      return;
    }

    setAiLoading(true);

    try {
      let prompt = `You are an expert academic essay editor and application assistant.\n`;
      if (localRules.trim()) {
        prompt += `\nCRITICAL SIDE RULES & GUIDELINES TO FOLLOW STRICTLY:\n${localRules.trim()}\n`;
      }

      if (actionType === "apply_rules") {
        prompt += `\nTask: Refine and adjust the following text so that it strictly adheres to the guidelines and side rules specified above.\n\nTEXT:\n"""\n${targetText}\n"""`;
      } else if (actionType === "polish") {
        prompt += `\nTask: Polish, fix grammar, enhance vocabulary, and make the text clear and compelling.\n\nTEXT:\n"""\n${targetText}\n"""`;
      } else if (actionType === "expand") {
        prompt += `\nTask: Expand on the points raised in the text while keeping tone academic and natural.\n\nTEXT:\n"""\n${targetText}\n"""`;
      } else {
        prompt += `\nTask: Rewrite the following text to make it more impactful and articulate.\n\nTEXT:\n"""\n${targetText}\n"""`;
      }

      const res = await api<{ message?: string; text?: string; response?: string }>("/chat", {
        method: "POST",
        body: JSON.stringify({ message: prompt }),
      });

      const aiResult = res.message || res.text || res.response || "";
      if (!aiResult) {
        toast.error("AI assistant returned no output. Try again.");
        return;
      }

      if (isSelectedOnly && textareaRef.current) {
        const before = value.substring(0, selStart);
        const after = value.substring(selEnd);
        const newFullText = before + aiResult.trim() + after;
        onChange(newFullText);
        toast.success("Selected text updated by AI assistant!");
      } else {
        onChange(aiResult.trim());
        toast.success("Essay updated by AI assistant!");
      }
    } catch (err) {
      toast.error("AI Assistant service unavailable. Please check settings or try again.");
    } finally {
      setAiLoading(false);
    }
  }

  function copyToClipboard() {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("Copied text to clipboard");
  }

  return (
    <div className="space-y-3 rounded-2xl border border-border/80 bg-card p-4 shadow-xs">
      {/* Top Action / Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
        <div className="flex items-center gap-2">
          {hasAiAssistant ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
              <Sparkles className="size-3.5" />
              Essay + AI Assistant
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
              Text with Counter
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {hasAiAssistant && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowRules((v) => !v)}
              className="h-8 px-2.5 text-xs gap-1.5"
            >
              <SlidersHorizontal className="size-3.5" />
              Side Rules {localRules ? "•" : ""}
            </Button>
          )}
          <Button type="button" variant="ghost" size="sm" onClick={copyToClipboard} className="h-8 px-2.5 text-xs">
            {copied ? <Check className="size-3.5 text-primary" /> : <Copy className="size-3.5" />}
          </Button>
        </div>
      </div>

      {/* Side Rules Drawer / Configuration */}
      {hasAiAssistant && showRules && (
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <SlidersHorizontal className="size-3.5 text-primary" />
              Side Rules & Essay Guidelines for AI
            </Label>
            <Button type="button" size="sm" variant="ghost" onClick={handleRulesSave} className="h-7 text-xs text-primary font-semibold">
              Save Rules
            </Button>
          </div>
          <Textarea
            rows={2}
            value={localRules}
            onChange={(e) => setLocalRules(e.target.value)}
            placeholder="e.g. Keep under 500 words. Highlight leadership in STEM. Tone: Professional & compelling."
            className="text-xs border-primary/20 bg-background"
          />
          <p className="text-[11px] text-muted-foreground">
            The AI writing assistant will strictly incorporate these side rules whenever refining your text.
          </p>
        </div>
      )}

      {/* AI Assistant Quick Toolbar */}
      {hasAiAssistant && (
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border/60 bg-muted/40 p-2">
          <span className="text-[11px] font-semibold text-muted-foreground px-1.5">AI Tools:</span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={aiLoading}
            onClick={() => runAiAssist("polish")}
            className="h-7 px-2.5 text-xs gap-1"
          >
            {aiLoading ? <Loader2 className="size-3 animate-spin" /> : <Wand2 className="size-3" />}
            Polish Draft
          </Button>
          {localRules && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={aiLoading}
              onClick={() => runAiAssist("apply_rules")}
              className="h-7 px-2.5 text-xs gap-1 text-primary"
            >
              {aiLoading ? <Loader2 className="size-3 animate-spin" /> : <Sparkles className="size-3" />}
              Apply Side Rules
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={aiLoading}
            onClick={() => runAiAssist("rewrite_selection")}
            className="h-7 px-2.5 text-xs gap-1"
          >
            Rewrite Selection
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={aiLoading}
            onClick={() => runAiAssist("expand")}
            className="h-7 px-2.5 text-xs gap-1"
          >
            Expand Text
          </Button>
        </div>
      )}

      {/* Main Textarea */}
      <Textarea
        ref={textareaRef}
        rows={7}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="resize-y text-xs leading-relaxed font-sans"
      />

      {/* Bottom Counter Bar */}
      <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
        <div className="flex items-center gap-3">
          <span>
            <strong className="font-semibold text-foreground">{wordCount}</strong> words
          </span>
          <span className="text-border">•</span>
          <span>
            <strong className="font-semibold text-foreground">{charCount}</strong> characters
          </span>
        </div>
        {hasAiAssistant && (
          <span className="text-[11px] text-muted-foreground/80 hidden sm:inline">
            Highlight any selection to AI-rewrite specific paragraphs
          </span>
        )}
      </div>
    </div>
  );
}
