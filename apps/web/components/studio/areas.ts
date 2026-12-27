import { BarChart3, BookOpen, Bot, CalendarDays, CreditCard, FilePen, Feather, FolderCog, GraduationCap, HeartHandshake, Home, KeyRound, Landmark, Layers, ListChecks, Mail, Megaphone, MessageCircle, NotebookPen, PenLine, Plane, Rows3, ShieldCheck, SlidersHorizontal, Sparkles, Star, Bookmark, Briefcase, UserRound, Users, type LucideIcon } from "lucide-react";
import type { DashTab } from "@/components/dashboard/shell/DashboardShell";
import { canViewTab } from "@/lib/permissions";
import type { Tracker } from "@/lib/studio/entries";
import type { Me } from "@/lib/types";

export type Page = { id: DashTab; label: string; icon: LucideIcon; hint?: string };
export type Area = { id: string; label: string; icon: LucideIcon; pages: Page[] };

export const TRACKER_ICONS: Record<string, LucideIcon> = { applications: GraduationCap, professors: Users, "job-tracker": Briefcase, "events-tracker": CalendarDays, "investor-tracker": Landmark };

const AREAS: Area[] = [
  { id: "work", label: "Work", icon: Briefcase, pages: [
    { id: "notes", label: "Notes", icon: NotebookPen, hint: "private notes links" },
    { id: "writing", label: "Writing studio", icon: FilePen, hint: "essay resume" },
    { id: "saved", label: "Saved scholarships", icon: Bookmark, hint: "shortlist" },
    { id: "ai", label: "AI advisor", icon: Sparkles, hint: "chat" },
    { id: "messages", label: "Messages", icon: MessageCircle },
    { id: "sessions", label: "Sessions", icon: CalendarDays, hint: "calls" },
    { id: "admission", label: "Admission help", icon: Plane },
  ] },
  { id: "people", label: "People", icon: Users, pages: [
    { id: "users", label: "Users", icon: Users, hint: "accounts" },
    { id: "onboarding", label: "Onboarding", icon: HeartHandshake, hint: "counsellors communities" },
    { id: "reviews", label: "Reviews", icon: Star },
    { id: "community", label: "Community", icon: Users },
  ] },
  { id: "content", label: "Content", icon: BookOpen, pages: [
    { id: "scholarships", label: "Scrape studio", icon: BookOpen, hint: "catalogue sources" },
    { id: "manager", label: "Posts", icon: PenLine, hint: "guides opportunities publish" },
    { id: "knowledge", label: "Quill knowledge", icon: Feather, hint: "funds rules" },
    { id: "writing-questions", label: "Writing questions", icon: ListChecks },
  ] },
  { id: "business", label: "Business", icon: BarChart3, pages: [
    { id: "traffic", label: "Traffic", icon: BarChart3, hint: "analytics visitors" },
    { id: "plans", label: "Plan features", icon: CreditCard, hint: "pricing" },
    { id: "ads", label: "Ads", icon: Megaphone },
    { id: "subscribers", label: "Newsletter", icon: Mail, hint: "subscribers email" },
  ] },
  { id: "system", label: "System", icon: FolderCog, pages: [
    { id: "system-settings", label: "System settings", icon: SlidersHorizontal, hint: "trackers lists steps" },
    { id: "roles", label: "Roles", hint: "permissions", icon: ShieldCheck },
    { id: "auth", label: "Auth studio", icon: KeyRound, hint: "sign in security" },
  ] },
  { id: "you", label: "You", icon: UserRound, pages: [
    { id: "profile", label: "Profile", icon: UserRound },
    { id: "ai-settings", label: "AI settings", icon: Bot },
    { id: "my-reviews", label: "Your reviews", icon: Star },
    { id: "counsellor", label: "Counsellor profile", icon: HeartHandshake },
  ] },
];

/** The menu: seven areas in place of one long list, with only the pages this person may open. */
export function areasFor(me: Me, trackers: Tracker[]): Area[] {
  return [
    { id: "home", label: "Home", icon: Home, pages: [{ id: "overview" as DashTab, label: "Home", icon: Home, hint: "overview" }] },
    { id: "trackers", label: "Trackers", icon: Rows3, pages: trackers.map((t) => ({ id: t.slug as DashTab, label: t.short, icon: TRACKER_ICONS[t.slug] ?? Layers, hint: t.title })) },
    ...AREAS,
  ]
    .map((a) => ({ ...a, pages: a.pages.filter((p) => canViewTab(me, p.id)) }))
    .filter((a) => a.pages.length);
}
