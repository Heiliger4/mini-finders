"use client";

import { createContext, useContext, useState } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  BLOG_CATEGORIES,
  FUNDS,
  MAX_GUIDE_VIDEOS,
  type VideoItem,
  SCHOLARSHIP_CATEGORIES,
  STUDY_LEVELS,
  REGIONS,
  COUNTRIES,
  FIELDS_OF_STUDY,
} from "@finders/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/components/providers/auth-provider";
import { CustomSelect } from "@/components/ui/custom-select";
import { LabeledSelect } from "@/components/ui/search-field";
import type { BlogPost, Scholarship } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { VideoListEditor } from "@/components/dashboard/VideoListEditor";
import { RichTextEditor } from "@/components/editor/RichTextEditor";
import { ProfileOpportunitiesTab } from "@/components/dashboard/workspace/ProfileOpportunitiesTab";
import { TableSkeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { AppLoadingState } from "@/components/ui/app-loading-state";
import { CompactPagination } from "@/components/scholarship/CompactPagination";
import { FileText, GraduationCap, Eye, Globe, Sparkles, FileEdit, Search, Trash2, CheckCircle2, Clock, Star, BookOpen, ShieldCheck, UploadCloud, X, Tag, Pencil, Award, Plus } from "lucide-react";

function FormField({
  label,
  children,
  className,
  required,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
  required?: boolean;
}) {
  return (
    <div className={className}>
      <Label className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
        {label}
        {required && <span className="text-primary font-bold">*</span>}
      </Label>
      {children}
    </div>
  );
}

/** The community being posted for, or "" for the person's own name. Every tab below reads it. */
const ActingAs = createContext("");
const inCommunity = (path: string, community: string) => (community ? `${path}${path.includes("?") ? "&" : "?"}community=${community}` : path);

export function ManagerSection() {
  const { me } = useAuth();
  const teams = me?.communities ?? [];
  const [acting, setActing] = useState(me?.postsAsSelf ? "" : (teams[0]?.id ?? ""));
  const name = teams.find((t) => t.id === acting)?.name;
  return (
    <ActingAs.Provider value={acting}>
      {(teams.length > 1 || (teams.length > 0 && me?.postsAsSelf)) && (
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <LabeledSelect label="Posting as">
            <CustomSelect value={acting} onChange={setActing} options={[...(me?.postsAsSelf ? [{ label: "Yourself", value: "" }] : []), ...teams.map((t) => ({ label: t.name, value: t.id }))]} />
          </LabeledSelect>
        </div>
      )}
      {teams.length === 1 && !me?.postsAsSelf && <p className="mb-6 text-[15px] text-muted-foreground">You are posting as <span className="font-semibold text-foreground">{name}</span>. Your name is kept in its history.</p>}
      {/* Keyed, so switching community starts with its own lists and empty forms. */}
      <Tabs key={acting} />
    </ActingAs.Provider>
  );
}

function Tabs() {
  const acting = useContext(ActingAs);
  const [tab, setTab] = useState<"blogs" | "opportunities" | "profile">("blogs");

  const myPosts = useQuery({ queryKey: ["me-blogs", acting], queryFn: () => api<BlogPost[]>(inCommunity("/me/blogs", acting)) });
  const scholarships = useQuery({
    queryKey: ["mgr-sch", acting],
    queryFn: () => api<{ items: Scholarship[]; count: number }>(inCommunity("/scholarships/mine?limit=1", acting)),
  });

  const postCount = myPosts.data?.length ?? 0;
  const schCount = scholarships.data?.count ?? 0;

  return (
    <div className="space-y-8">
      {/* Sub-navigation Header Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center ">
        {/* 2 Main Tabs: Blogs & Opportunities */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-border/60 bg-card p-1.5 shadow-sm">
          <button
            onClick={() => setTab("blogs")}
            className={`flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold transition-colors duration-200 cursor-pointer ${
              tab === "blogs"
                ? "bg-primary text-primary-foreground shadow-md"
                : "text-muted-foreground hover:bg-primary-soft hover:text-foreground"
            }`}
          >
            <FileText className="size-4" />
            <span>Blogs & Guides</span>
            <span className="ml-1.5 rounded-full bg-primary-foreground/20 px-2 py-0.5 text-[11px] font-extrabold">
              {postCount}
            </span>
          </button>

          <button
            onClick={() => setTab("opportunities")}
            className={`flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold transition-colors duration-200 cursor-pointer ${
              tab === "opportunities"
                ? "bg-primary text-primary-foreground shadow-md"
                : "text-muted-foreground hover:bg-primary-soft hover:text-foreground"
            }`}
          >
            <GraduationCap className="size-4" />
            <span>Opportunities</span>
            <span className="ml-1.5 rounded-full bg-primary-foreground/20 px-2 py-0.5 text-[11px] font-extrabold">
              {schCount}
            </span>
          </button>

          <button
            onClick={() => setTab("profile")}
            className={`flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold transition-colors duration-200 cursor-pointer ${
              tab === "profile" ? "bg-primary text-primary-foreground shadow-md" : "text-muted-foreground hover:bg-primary-soft hover:text-foreground"
            }`}
          >
            <Award className="size-4" />
            <span>Profile building</span>
          </button>
        </div>
      </div>

      {/* Tab Contents */}
      {tab === "blogs" && <BlogsManagerTab />}
      {tab === "opportunities" && <OpportunitiesManagerTab />}
      {tab === "profile" && <ProfileOpportunitiesTab community={acting} />}
    </div>
  );
}

/* ───────────────────────────────────────────────────────────── */
/* 1. BLOGS & GUIDES TAB                                         */
/* ───────────────────────────────────────────────────────────── */
function BlogsManagerTab() {
  const acting = useContext(ActingAs);
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ["me-blogs", acting], queryFn: () => api<BlogPost[]>(inCommunity("/me/blogs", acting)) });
  const sysSettings = useQuery({
    queryKey: ["system-settings"],
    queryFn: () => api<{ blog_categories: string[] }>("/system-settings"),
  });

  const categories = sysSettings.data?.blog_categories ?? BLOG_CATEGORIES.filter((c) => c.id).map((c) => c.id);

  const [search, setSearch] = useState("");

  // In-Page Add/Edit Plate State
  const [plateOpen, setPlateOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [category, setCategory] = useState(categories[0] ?? "guide");
  const [funds, setFunds] = useState<string[]>([]);
  const [content, setContent] = useState("");
  const [cover, setCover] = useState("");
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [published, setPublished] = useState(false); // UNCHECKED BY DEFAULT
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPolishing, setIsPolishing] = useState(false);
  const [deleteTargetPost, setDeleteTargetPost] = useState<BlogPost | null>(null);

  function startCreate() {
    setEditingId(null);
    setTitle("");
    setExcerpt("");
    setCategory(categories[0] ?? "guide");
    setFunds([]);
    setContent("");
    setCover("");
    setVideos([]);
    setPublished(false);
    setPlateOpen(true);
  }

  function startEdit(blog: BlogPost) {
    setEditingId(blog.id);
    setTitle(blog.title);
    setExcerpt(blog.excerpt ?? "");
    setCategory(blog.category ?? categories[0] ?? "guide");
    setFunds(blog.funds ?? []);
    setContent(blog.content ?? "");
    setCover(blog.cover_image_url ?? "");
    setVideos(blog.videos ?? []);
    setPublished(Boolean(blog.published));
    setPlateOpen(true);
  }

  async function handlePolishWithAi() {
    const rawText = content.trim() || excerpt.trim() || title.trim();
    if (!rawText) {
      toast.error("Type your thoughts or a title first, then click Polish by AI.");
      return;
    }

    try {
      setIsPolishing(true);
      toast.info("AI is polishing and structuring your thoughts...");
      const res = await api<{ excerpt: string; content: string }>("/blogs/ai-generate", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim() || "Scholarship Application Guide",
          category,
          rawText,
        }),
      });
      if (res.excerpt) setExcerpt(res.excerpt);
      if (res.content) setContent(res.content);
      toast.success("Article thoughts polished into a rich guide!");
    } catch {
      toast.error("Failed to polish guide with AI.");
    } finally {
      setIsPolishing(false);
    }
  }

  async function submitForm() {
    if (!title.trim() || !content.trim()) {
      toast.error("Please provide both title and article content.");
      return;
    }

    const payload = {
      title: title.trim(),
      excerpt: excerpt.trim() || null,
      category,
      funds,
      content,
      cover_image_url: cover || null,
      videos,
      published,
    };

    try {
      setIsSubmitting(true);
      if (editingId) {
        await api(`/blogs/${editingId}`, { method: "PATCH", body: JSON.stringify(payload) });
        toast.success("Article updated successfully!");
      } else {
        await api("/blogs", { method: "POST", body: JSON.stringify({ ...payload, community_id: acting || undefined }) });
        toast.success("Article created successfully!");
      }
      setPlateOpen(false);
      await qc.invalidateQueries({ queryKey: ["me-blogs"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save article.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const posts = list.data ?? [];
  const filtered = posts.filter(
    (p) =>
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      (p.excerpt && p.excerpt.toLowerCase().includes(search.toLowerCase()))
  );

  const publishedCount = posts.filter((p) => p.published).length;
  const draftCount = posts.filter((p) => !p.published).length;

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/40 pb-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search blogs by title or excerpt..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 h-10 rounded-xl border-border/60 bg-card"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold mr-2">
            <span className="inline-flex items-center gap-1 rounded-xl bg-primary-soft border border-primary-border px-3 py-1.5 font-bold text-primary">
              Published: {publishedCount}
            </span>
            <span className="inline-flex items-center gap-1 rounded-xl bg-muted px-3 py-1.5 font-bold text-muted-foreground">
              Drafts: {draftCount}
            </span>
          </div>

          <Button onClick={startCreate} className="h-10 gap-1.5">
            <Plus className="size-4" />
            <span>Add Blog</span>
          </Button>
        </div>
      </div>

      {/* IN-PAGE ADD / EDIT PLATE FOR BLOGS */}
      {plateOpen && (
        <div className="rounded-3xl border border-primary-border bg-card p-6 space-y-6 animate-in fade-in duration-200">
          <div className="flex items-center justify-between border-b border-border/40 pb-4">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl border border-primary-border bg-primary-soft text-primary">
                <Sparkles className="size-4" />
              </span>
              <div>
                <h3 className="font-display text-lg font-extrabold text-foreground">
                  {editingId ? "Edit Blog Article" : "Create New Blog"}
                </h3>
                <p className="text-xs text-muted-foreground">
                  Write, polish with AI, and publish guides for applicants.
                </p>
              </div>
            </div>

            {/* TOP RIGHT X BUTTON */}
            <button
              type="button"
              onClick={() => setPlateOpen(false)}
              className="grid size-8 place-items-center rounded-xl border border-border/60 bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer"
              title="Close Plate"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* Form Content */}
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FormField label="Article Title *" required className="lg:col-span-2">
                <Input
                  placeholder="e.g. 10 Tips to Win the Chevening Scholarship"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-11 rounded-xl"
                />
              </FormField>

              <FormField label="Category">
                <Select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="h-11 rounded-xl capitalize"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Short Tagline / Excerpt" className="sm:col-span-2 lg:col-span-3">
                <Input
                  placeholder="High-level single sentence preview..."
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  className="h-11 rounded-xl"
                />
              </FormField>
            </div>

            <fieldset>
              <legend className="text-xs font-semibold text-muted-foreground">Funds this guide is about</legend>
              <p className="mt-1 text-[13px] text-muted-foreground">It appears on those funds&apos; pages. For a new guide, leave empty to work it out from the title.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {FUNDS.map((f) => (
                  <button
                    key={f.slug}
                    type="button"
                    aria-pressed={funds.includes(f.slug)}
                    onClick={() => setFunds(funds.includes(f.slug) ? funds.filter((v) => v !== f.slug) : [...funds, f.slug])}
                    className={`h-9 cursor-pointer rounded-lg border px-3 text-[13px] font-medium transition-colors ${funds.includes(f.slug) ? "border-primary bg-primary-soft text-primary" : "border-input hover:bg-muted"}`}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
            </fieldset>

            {/* Cover Asset Upload */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-muted-foreground">Cover Image Asset</Label>
              <div className="flex items-center gap-4 rounded-2xl border border-dashed border-border p-3.5 bg-muted/20">
                {cover ? (
                  <div className="relative size-20 rounded-xl overflow-hidden border border-primary-border shrink-0">
                    <img loading="lazy" decoding="async" src={cover} alt="Cover" className="size-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setCover("")}
                      className="absolute top-1 right-1 grid size-5 place-items-center rounded-full bg-urgent text-white"
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                ) : (
                  <div className="grid size-12 place-items-center rounded-xl bg-primary-soft text-primary shrink-0">
                    <UploadCloud className="size-6" />
                  </div>
                )}
                <div className="space-y-1">
                  <label className="inline-flex items-center gap-1.5 rounded-xl border border-primary-border bg-primary-soft px-3.5 py-1.5 text-xs font-bold text-primary hover:bg-primary-muted transition cursor-pointer">
                    <UploadCloud className="size-3.5" />
                    <span>{cover ? "Change Cover" : "Upload Cover Image"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const fd = new FormData();
                        fd.append("file", f);
                        try {
                          const res = await api<{ url: string }>("/uploads/image?kind=cover", {
                            method: "POST",
                            body: fd,
                          });
                          setCover(res.url);
                          toast.success("Cover image uploaded!");
                        } catch {
                          toast.error("Image upload failed");
                        }
                      }}
                    />
                  </label>
                  <p className="text-[11px] text-muted-foreground">High resolution banner image for article listings.</p>
                </div>
              </div>
            </div>

            {/* Rich Editor + Polish by AI Button */}
            <div className="space-y-2">
              <div className="flex items-center justify-between border-b border-border/40 pb-2">
                <Label className="text-xs font-bold text-primary flex items-center gap-1.5">
                  <FileEdit className="size-3.5" />
                  <span>Article Content & Guide Draft</span>
                </Label>

                {/* POLISH BY AI BUTTON */}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void handlePolishWithAi()}
                  disabled={isPolishing}
                  className="flex items-center gap-1.5 rounded-xl border-primary-border bg-primary-soft px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary hover:text-primary-foreground transition cursor-pointer shadow-xs"
                >
                  <Sparkles className={`size-3.5 ${isPolishing ? "animate-spin" : ""}`} />
                  <span>{isPolishing ? "Polishing..." : "Polish by AI"}</span>
                </Button>
              </div>

              <RichTextEditor value={content} onChange={setContent} />
            </div>

            <fieldset>
              <legend className="text-xs font-semibold text-muted-foreground">Videos</legend>
              <p className="mb-3 mt-1 text-[13px] text-muted-foreground">They play at the end of the guide, in this order.</p>
              <VideoListEditor videos={videos} onChange={setVideos} max={MAX_GUIDE_VIDEOS} notes />
            </fieldset>

            {/* Publish Immediately Checkbox (UNCHECKED BY DEFAULT) */}
            <div className="pt-2">
              <label className="flex items-center gap-2.5 cursor-pointer text-xs font-bold text-foreground select-none">
                <input
                  type="checkbox"
                  checked={published}
                  onChange={(e) => setPublished(e.target.checked)}
                  className="size-4 rounded accent-primary cursor-pointer"
                />
                <span>Publish immediately on save</span>
              </label>
            </div>
          </div>

          {/* BOTTOM RIGHT SAVE BUTTON */}
          <div className="flex items-center justify-end border-t border-border/40 pt-4">
            <Button
              onClick={() => void submitForm()}
              disabled={isSubmitting}
              className="rounded-xl px-8 text-xs font-bold shadow-md bg-primary text-primary-foreground transition-colors"
            >
              {isSubmitting ? "Saving..." : "Save"}
            </Button>
          </div>
        </div>
      )}

      {/* POSTS LIST GRID */}
      {list.isLoading ? (
        <AppLoadingState title="Loading Articles..." description="Fetching your published blogs & application guides..." />
      ) : !filtered.length ? (
        <div className="rounded-3xl border border-dashed border-border/60 py-16 text-center bg-card/40">
          <BookOpen className="mx-auto size-10 text-primary opacity-60" />
          <p className="mt-3 font-display text-lg font-bold text-foreground">No articles created yet</p>
          <p className="mt-1 text-xs text-muted-foreground max-w-sm mx-auto">
            Click &quot;Add Blog&quot; above to draft articles and publish to your audience.
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="group relative flex flex-col gap-4 rounded-2xl border border-border/60 bg-card p-5 transition-colors hover:border-primary-border sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-4">
                <div className="relative flex size-14 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary border border-primary-border overflow-hidden">
                  {p.cover_image_url ? (
                    <img loading="lazy" decoding="async" src={p.cover_image_url} alt="" className="size-full object-cover" />
                  ) : (
                    <BookOpen className="size-6" />
                  )}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h4 className="font-bold text-foreground group-hover:text-primary transition-colors text-base">
                      {p.title}
                    </h4>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold   ${
                        p.published
                          ? "bg-primary-soft text-primary border border-primary-border"
                          : "bg-muted text-muted-foreground border border-border/50"
                      }`}
                    >
                      {p.published ? (
                        <>
                          <CheckCircle2 className="size-3" /> Published
                        </>
                      ) : (
                        <>
                          <Clock className="size-3" /> Draft
                        </>
                      )}
                    </span>
                    {p.category && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-secondary/50 px-2.5 py-0.5 text-[11px] font-medium text-secondary-foreground">
                        <Tag className="size-3" />
                        {p.category}
                      </span>
                    )}
                  </div>
                  {p.excerpt && (
                    <p className="text-xs text-muted-foreground line-clamp-1">{p.excerpt}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                {/* PENCIL EDIT ICON BUTTON */}
                <button
                  type="button"
                  onClick={() => startEdit(p)}
                  className="grid size-9 place-items-center rounded-xl border border-border/60 bg-muted/40 text-muted-foreground hover:border-primary-border hover:text-primary transition cursor-pointer"
                  title="Edit Article"
                >
                  <Pencil className="size-4" />
                </button>

                <Button
                  size="sm"
                  variant={p.published ? "outline" : "primary"}
                  className={`h-9 rounded-xl text-xs font-semibold cursor-pointer ${
                    !p.published
                      ? "bg-primary text-primary-foreground shadow-sm "
                      : "border-border/60 hover:text-primary"
                  }`}
                  onClick={async () => {
                    await api(`/blogs/${p.id}`, {
                      method: "PATCH",
                      body: JSON.stringify({ published: !p.published }),
                    });
                    toast.success(p.published ? "Post unpublished" : "Post published!");
                    await qc.invalidateQueries({ queryKey: ["me-blogs"] });
                  }}
                >
                  {p.published ? "Unpublish" : "Publish"}
                </Button>

                <button
                  type="button"
                  onClick={() => setDeleteTargetPost(p)}
                  className="grid size-9 place-items-center rounded-xl border border-border/60 bg-muted/40 text-muted-foreground hover:border-urgent/40 hover:text-urgent transition cursor-pointer"
                  title="Delete Article"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CONFIRM DELETE POST DIALOG */}
      <ConfirmDialog
        open={Boolean(deleteTargetPost)}
        onOpenChange={(open) => !open && setDeleteTargetPost(null)}
        title="Delete Post / Guide"
        description={`Are you sure you want to delete "${deleteTargetPost?.title}"? This action cannot be undone.`}
        confirmLabel="Delete"
        variant="danger"
        onConfirm={async () => {
          if (!deleteTargetPost) return;
          await api(`/blogs/${deleteTargetPost.id}`, { method: "DELETE" });
          toast.success("Post deleted");
          await qc.invalidateQueries({ queryKey: ["me-blogs"] });
          setDeleteTargetPost(null);
        }}
      />
    </div>
  );
}

/* ───────────────────────────────────────────────────────────── */
/* 2. OPPORTUNITIES & SCHOLARSHIPS TAB                           */
/* ───────────────────────────────────────────────────────────── */
const SCH_PAGE_SIZE = 20;

function OpportunitiesManagerTab() {
  const acting = useContext(ActingAs);
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  // Searched and paged on the server: a manager can own hundreds of listings.
  const list = useQuery({
    queryKey: ["mgr-sch", acting, page, search],
    queryFn: () => {
      const p = new URLSearchParams({ page: String(page), limit: String(SCH_PAGE_SIZE), sort: "created_at" });
      if (search.trim()) p.set("q", search.trim());
      return api<{ items: Scholarship[]; count: number }>(inCommunity(`/scholarships/mine?${p}`, acting));
    },
    placeholderData: keepPreviousData,
  });
  const sysSettings = useQuery({
    queryKey: ["system-settings"],
    queryFn: () =>
      api<{
        countries: string[];
        fields_of_study: string[];
        categories: string[];
        study_levels: string[];
        regions: string[];
      }>("/system-settings"),
  });

  const categories = sysSettings.data?.categories ?? Array.from(SCHOLARSHIP_CATEGORIES);
  const studyLevels = sysSettings.data?.study_levels ?? Array.from(STUDY_LEVELS);
  const regions = sysSettings.data?.regions ?? Array.from(REGIONS);
  const countries = sysSettings.data?.countries ?? Array.from(COUNTRIES);
  const fieldsOfStudy = sysSettings.data?.fields_of_study ?? Array.from(FIELDS_OF_STUDY);

  // In-Page Add/Edit Plate State
  const [plateOpen, setPlateOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [form, setForm] = useState({
    title: "",
    provider: "",
    category: categories[0] ?? "General",
    country: countries[0] ?? "United States",
    fields_of_study: fieldsOfStudy[0] ?? "Computer Science",
    study_level: studyLevels[0] ?? "Masters",
    region: regions[0] ?? "Global",
    amount: "",
    short_summary: "",
    description: "",
    fully_funded: false,
    featured: false,
    application_fee: "",
    application_link: "",
  });
  const [deleteTargetSch, setDeleteTargetSch] = useState<Scholarship | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);

  function startCreate() {
    setEditingId(null);
    setForm({
      title: "",
      provider: "",
      category: categories[0] ?? "General",
      country: countries[0] ?? "United States",
      fields_of_study: fieldsOfStudy[0] ?? "Computer Science",
      study_level: studyLevels[0] ?? "Masters",
      region: regions[0] ?? "Global",
      amount: "",
      short_summary: "",
      description: "",
      fully_funded: false,
      featured: false,
      application_fee: "",
      application_link: "",
    });
    setPlateOpen(true);
  }

  function startEdit(s: Scholarship) {
    setEditingId(s.id);
    setForm({
      title: s.title,
      provider: s.provider ?? "",
      category: s.category ?? categories[0] ?? "General",
      country: s.country ?? countries[0] ?? "United States",
      fields_of_study: s.fields_of_study ?? fieldsOfStudy[0] ?? "Computer Science",
      study_level: s.study_level ?? studyLevels[0] ?? "Masters",
      region: s.region ?? regions[0] ?? "Global",
      amount: s.amount ?? "",
      short_summary: s.short_summary ?? "",
      description: s.description ?? "",
      fully_funded: Boolean(s.fully_funded),
      featured: Boolean(s.featured),
      application_fee: s.application_fee ?? "",
      application_link: s.application_link ?? "",
    });
    setPlateOpen(true);
  }

  async function submitForm() {
    if (!form.title.trim()) {
      toast.error("Please enter a scholarship title.");
      return;
    }
    try {
      setIsSubmitting(true);
      if (editingId) {
        await api(`/scholarships/${editingId}`, { method: "PATCH", body: JSON.stringify(form) });
        toast.success("Opportunity updated successfully!");
      } else {
        await api("/scholarships", { method: "POST", body: JSON.stringify({ ...form, community_id: acting || undefined }) });
        toast.success("Scholarship posted successfully!");
      }
      setPlateOpen(false);
      await qc.invalidateQueries({ queryKey: ["mgr-sch"] });
    } catch {
      toast.error("Could not save opportunity.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const filtered = list.data?.items ?? [];
  const total = list.data?.count ?? 0;

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/40 pb-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by title, university or country..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-10 h-10 rounded-xl border-border/60 bg-card"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-primary-border bg-primary-soft px-3 py-1.5 text-xs font-bold text-primary mr-2">
            <GraduationCap className="size-3.5" /> Total: {total}
          </span>

          <Button onClick={startCreate} className="h-10 gap-1.5">
            <Plus className="size-4" />
            <span>Add Opportunity</span>
          </Button>
        </div>
      </div>

      {/* IN-PAGE ADD / EDIT PLATE FOR OPPORTUNITIES */}
      {plateOpen && (
        <div className="rounded-3xl border border-primary-border bg-card p-6 space-y-6 animate-in fade-in duration-200">
          <div className="flex items-center justify-between border-b border-border/40 pb-4">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl border border-primary-border bg-primary-soft text-primary">
                <Award className="size-4" />
              </span>
              <div>
                <h3 className="font-display text-lg font-extrabold text-foreground">
                  {editingId ? "Edit Scholarship Opportunity" : "Post Scholarship Opportunity"}
                </h3>
                <p className="text-xs text-muted-foreground">
                  List official grants, fellowships, and university funding programs.
                </p>
              </div>
            </div>

            {/* TOP RIGHT X BUTTON */}
            <button
              type="button"
              onClick={() => setPlateOpen(false)}
              className="grid size-8 place-items-center rounded-xl border border-border/60 bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer"
              title="Close Plate"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* Form Content */}
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FormField label="Scholarship Title *" required className="sm:col-span-2">
                <Input
                  placeholder="e.g. Chevening Excellence Scholarship 2025"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="h-11 rounded-xl"
                />
              </FormField>

              <FormField label="Provider / Host Institution">
                <Input
                  placeholder="e.g. UK Government / Oxford"
                  value={form.provider}
                  onChange={(e) => setForm({ ...form, provider: e.target.value })}
                  className="h-11 rounded-xl"
                />
              </FormField>

              <FormField label="Category">
                <Select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="h-11 rounded-xl"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Degree / Study Level">
                <Select
                  value={form.study_level}
                  onChange={(e) => setForm({ ...form, study_level: e.target.value })}
                  className="h-11 rounded-xl"
                >
                  {studyLevels.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Geographic Region">
                <Select
                  value={form.region}
                  onChange={(e) => setForm({ ...form, region: e.target.value })}
                  className="h-11 rounded-xl"
                >
                  {regions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Country Location">
                <Select
                  value={form.country}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                  className="h-11 rounded-xl"
                >
                  <option value="">Select country…</option>
                  {countries.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Field of Study">
                <Select
                  value={form.fields_of_study}
                  onChange={(e) => setForm({ ...form, fields_of_study: e.target.value })}
                  className="h-11 rounded-xl"
                >
                  <option value="">Select field of study…</option>
                  {fieldsOfStudy.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Amount / Funding Allowance">
                <Input
                  placeholder="e.g. Full tuition + £1,400 monthly stipend"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  className="h-11 rounded-xl"
                />
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Short Summary (Cards)">
                <Textarea
                  placeholder="2–3 sentences highlighting key benefits and deadline..."
                  value={form.short_summary}
                  onChange={(e) => setForm({ ...form, short_summary: e.target.value })}
                  rows={3}
                  className="rounded-xl"
                />
              </FormField>

              <FormField label="Full Eligibility & Process Description">
                <Textarea
                  placeholder="Detailed coverage of requirements, selection process, document list..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={3}
                  className="rounded-xl"
                />
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField label="Application URL Link" className="sm:col-span-2">
                <Input
                  placeholder="https://chevening.org/apply"
                  value={form.application_link}
                  onChange={(e) => setForm({ ...form, application_link: e.target.value })}
                  className="h-11 rounded-xl"
                />
              </FormField>

              <FormField label="Application Fee">
                <Input
                  placeholder="e.g. Free / $50"
                  value={form.application_fee}
                  onChange={(e) => setForm({ ...form, application_fee: e.target.value })}
                  className="h-11 rounded-xl"
                />
              </FormField>
            </div>

            {/* Toggle Badges */}
            <div className="grid gap-4 sm:grid-cols-2 pt-2">
              <label
                className={`flex cursor-pointer items-center justify-between rounded-2xl border p-4 transition select-none ${
                  form.fully_funded ? "border-primary-border bg-primary-soft text-primary" : "border-border/60 bg-muted/20 text-muted-foreground"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Sparkles className="size-5 text-primary" />
                  <div>
                    <p className="text-xs font-bold text-foreground">Fully Funded</p>
                    <p className="text-[11px] text-muted-foreground">Covers tuition & living expenses</p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={form.fully_funded}
                  onChange={(e) => setForm({ ...form, fully_funded: e.target.checked })}
                  className="size-4 rounded accent-primary cursor-pointer"
                />
              </label>

              <label
                className={`flex cursor-pointer items-center justify-between rounded-2xl border p-4 transition select-none ${
                  form.featured ? "border-primary-border bg-primary-soft text-primary" : "border-border/60 bg-muted/20 text-muted-foreground"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Star className="size-5 text-primary" />
                  <div>
                    <p className="text-xs font-bold text-foreground">Feature on Homepage</p>
                    <p className="text-[11px] text-muted-foreground">Pin to top hero showcases</p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  className="size-4 rounded accent-primary cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* BOTTOM RIGHT SAVE BUTTON */}
          <div className="flex items-center justify-end border-t border-border/40 pt-4">
            <Button
              onClick={() => void submitForm()}
              disabled={isSubmitting}
              className="rounded-xl px-8 text-xs font-bold shadow-md bg-primary text-primary-foreground transition-colors"
            >
              {isSubmitting ? "Saving..." : "Save"}
            </Button>
          </div>
        </div>
      )}

      {/* SCHOLARSHIPS TABLE VIEW */}
      {list.isLoading ? (
        <AppLoadingState title="Loading Opportunities..." description="Fetching scholarships, grants, and fellowship listings..." />
      ) : !filtered.length ? (
        <div className="rounded-3xl border border-dashed border-border/60 py-16 text-center bg-card/40">
          <GraduationCap className="mx-auto size-10 text-primary opacity-60" />
          <p className="mt-3 font-display text-lg font-bold text-foreground">No scholarships listed</p>
          <p className="mt-1 text-xs text-muted-foreground max-w-sm mx-auto">
            Click &quot;Add Opportunity&quot; above to list official grants and funding programs.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border/60 bg-card ">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead className="border-b border-border/60 bg-muted/60 text-xs font-bold text-muted-foreground">
                <tr>
                  <th className="px-6 py-4">Title & Opportunity</th>
                  <th className="px-6 py-4">Country & Region</th>
                  <th className="px-6 py-4">Category</th>
                  <th className="px-6 py-4 text-center">Views</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {filtered.map((s) => (
                  <tr key={s.id} className="transition-colors hover:bg-primary-soft group">
                    <td className="px-6 py-4 font-semibold text-foreground">
                      <div className="flex items-center gap-3">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary border border-primary-border">
                          <Award className="size-4" />
                        </div>
                        <div>
                          <p className="font-bold text-foreground group-hover:text-primary transition-colors">
                            {s.title}
                          </p>
                          {s.provider && <p className="text-xs text-muted-foreground">{s.provider}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-xs font-medium">
                      <div className="flex items-center gap-1.5 text-foreground">
                        <Globe className="size-3.5 text-primary" />
                        <span>{s.country || "Global"}</span>
                      </div>
                      {s.region && <span className="text-[11px] text-muted-foreground">{s.region}</span>}
                    </td>
                    <td className="px-6 py-4 text-xs">
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-1 text-xs font-medium text-primary border border-primary-border">
                        {s.category || "General"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-muted/80 px-3 py-1 text-xs font-bold text-foreground border border-border/50">
                        <Eye className="size-3.5 text-primary" />
                        {s.view_count ?? 0}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {/* PENCIL EDIT ICON BUTTON */}
                        <button
                          type="button"
                          onClick={() => startEdit(s)}
                          className="grid size-8 place-items-center rounded-xl border border-border/60 bg-muted/40 text-muted-foreground hover:border-primary-border hover:text-primary transition cursor-pointer"
                          title="Edit Opportunity"
                        >
                          <Pencil className="size-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTargetSch(s)}
                          className="grid size-8 place-items-center rounded-xl border border-border/60 bg-muted/40 text-muted-foreground hover:border-urgent/40 hover:text-urgent transition cursor-pointer"
                          title="Delete Opportunity"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <CompactPagination
        page={page}
        pages={Math.max(1, Math.ceil(total / SCH_PAGE_SIZE))}
        onChange={setPage}
        total={total}
        pageSize={SCH_PAGE_SIZE}
      />

      {/* CONFIRM DELETE SCHOLARSHIP DIALOG */}
      <ConfirmDialog
        open={Boolean(deleteTargetSch)}
        onOpenChange={(open) => !open && setDeleteTargetSch(null)}
        title="Delete Opportunity"
        description={`Are you sure you want to delete scholarship "${deleteTargetSch?.title}"? This action cannot be undone.`}
        confirmLabel="Delete"
        variant="danger"
        onConfirm={async () => {
          if (!deleteTargetSch) return;
          await api(`/scholarships/${deleteTargetSch.id}`, { method: "DELETE" });
          toast.success("Opportunity deleted");
          await qc.invalidateQueries({ queryKey: ["mgr-sch"] });
          setDeleteTargetSch(null);
        }}
      />
    </div>
  );
}
