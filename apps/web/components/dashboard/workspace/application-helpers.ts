import type { TRACKER_STATUSES } from "@finders/shared";

export const STATUS_CONFIG: Record<
  (typeof TRACKER_STATUSES)[number],
  { label: string; headerColor: string; badgeColor: string; border: string }
> = {
  interested: {
    label: "Interested",
    headerColor: "bg-slate-100 text-slate-700 dark:bg-slate-500/10 dark:text-slate-300",
    badgeColor: "bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-500/20 dark:text-slate-200 dark:border-slate-500/30",
    border: "border-slate-300 dark:border-slate-500/30",
  },
  preparing: {
    label: "Preparing",
    headerColor: "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400",
    badgeColor: "bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500/30",
    border: "border-blue-300 dark:border-blue-500/30",
  },
  applied: {
    label: "Applied",
    headerColor: "bg-primary-soft text-primary",
    badgeColor: "bg-primary-muted text-primary border-primary-border",
    border: "border-primary-border",
  },
  interview: {
    label: "Interview",
    headerColor: "bg-amber-50 text-amber-800 dark:bg-amber/10 dark:text-amber-400",
    badgeColor: "bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30",
    border: "border-amber-300 dark:border-amber-500/30",
  },
  accepted: {
    label: "Accepted",
    headerColor: "bg-emerald-50 text-emerald-700 dark:bg-emerald/10 dark:text-emerald-400",
    badgeColor: "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald/25",
    border: "border-emerald-300 dark:border-emerald/25",
  },
  rejected: {
    label: "Rejected",
    headerColor: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400",
    badgeColor: "bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/30",
    border: "border-rose-300 dark:border-rose-500/30",
  },
};

export const PRIORITY_TONE: Record<string, "muted" | "primary" | "amber" | "urgent"> = {
  low: "muted",
  medium: "primary",
  high: "amber",
  urgent: "urgent",
};

export interface ExtendedNotesData {
  essay_url?: string;
  essay_prompt?: string;
  target_term?: string;
  application_fee?: string;
  fee_waived?: boolean;
  user_notes?: string;
  checklist?: {
    transcript?: boolean;
    resume?: boolean;
    test_scores?: boolean;
    recs?: boolean;
  };
}

export function parseNotes(rawNotes?: string | null): ExtendedNotesData {
  if (!rawNotes) return {};
  try {
    if (rawNotes.trim().startsWith("{")) {
      return JSON.parse(rawNotes) as ExtendedNotesData;
    }
  } catch {
    // Return text fallback
  }
  return { user_notes: rawNotes };
}

export function normalizeUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

// Strict URL Validator - Rejects single-word gibberish like WDEQWDEQWEDCW or DSFSDFEWWEFE
export function isValidUrl(rawUrl: string): boolean {
  const url = rawUrl.trim();
  if (!url) return false;
  const domainPattern = /^(https?:\/\/)?([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(\/.*)?$/;
  if (!domainPattern.test(url)) return false;
  try {
    const full = url.startsWith("http") ? url : `https://${url}`;
    const parsed = new URL(full);
    return Boolean(parsed.hostname && parsed.hostname.includes("."));
  } catch {
    return false;
  }
}

