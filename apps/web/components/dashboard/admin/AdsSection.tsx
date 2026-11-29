"use client";

import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ImagePlus,
  Megaphone,
  Eye,
  MousePointerClick,
  TrendingUp,
  Trash2,
  CheckCircle2,
  Layers,
  UploadCloud,
  X,
  ExternalLink,
  Phone,
  Mail,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { AD_PLACEMENTS } from "@finders/shared";
type AdPlacement = (typeof AD_PLACEMENTS)[number]["value"];
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { cn } from "@/lib/cn";
import { StatRowSkeleton, TableSkeleton } from "@/components/ui/skeleton";

type AdRow = {
  id: string;
  title: string;
  placement: string;
  active: boolean;
  impressions: number;
  clicks: number;
  ctr: number;
  description?: string | null;
  image_url?: string | null;
  link_url?: string | null;
  phone?: string | null;
  email?: string | null;
};

const SECTIONS = [
  { id: "home", label: "Home page", match: (v: string) => v.startsWith("home-") },
  { id: "find", label: "Find scholarships", match: (v: string) => v.startsWith("find-") },
  { id: "guides", label: "Guides", match: (v: string) => v.startsWith("guide") },
  { id: "creators", label: "Creators", match: (v: string) => v.startsWith("creators") },
  { id: "scholarship", label: "Scholarship pages", match: (v: string) => v.startsWith("scholarship") },
  { id: "dashboard", label: "Dashboard", match: (v: string) => v === "dashboard" },
  { id: "site", label: "Site-wide", match: (v: string) => v === "sidebar" },
];

const emptyForm = {
  title: "",
  link_url: "",
  description: "",
  image_url: "",
  phone: "",
  email: "",
  active: true,
};

export function AdsSection() {
  const qc = useQueryClient();
  const [section, setSection] = useState(SECTIONS[0].id);
  const [placement, setPlacement] = useState<AdPlacement>(AD_PLACEMENTS[0].value);
  const [form, setForm] = useState(emptyForm);
  const [uploading, setUploading] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<AdRow | null>(null);
  const [busy, setBusy] = useState(false);

  const slots = useMemo(
    () => AD_PLACEMENTS.filter((p) => SECTIONS.find((s) => s.id === section)?.match(p.value)),
    [section],
  );

  const ads = useQuery({
    queryKey: ["admin-ads"],
    queryFn: () => api<AdRow[]>("/admin/ads/analytics"),
  });

  const inSlot = (ads.data ?? []).filter((a) => a.placement === placement);
  const inSection = (ads.data ?? []).filter((a) => slots.some((s) => s.value === a.placement));
  const totals = (ads.data ?? []).reduce(
    (a, x) => ({ impressions: a.impressions + x.impressions, clicks: a.clicks + x.clicks }),
    { impressions: 0, clicks: 0 },
  );

  function pickSection(id: string) {
    setSection(id);
    const first = AD_PLACEMENTS.find((p) => SECTIONS.find((s) => s.id === id)?.match(p.value));
    if (first) setPlacement(first.value);
  }

  async function uploadImage(file: File) {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await api<{ url: string }>("/uploads/image?kind=ads", { method: "POST", body: fd });
      setForm((f) => ({ ...f, image_url: res.url }));
      toast.success("Ad creative uploaded");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function createAd() {
    if (!form.title) {
      toast.error("Please enter an ad title.");
      return;
    }
    setBusy(true);
    try {
      await api("/admin/ads", {
        method: "POST",
        body: JSON.stringify({ ...form, placement }),
      });
      toast.success("Ad saved to this section!");
      setForm(emptyForm);
      await qc.invalidateQueries({ queryKey: ["admin-ads"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create ad");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Stat Cards */}
      {ads.isLoading ? (
        <StatRowSkeleton />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            icon={Eye}
            label="Total Impressions"
            value={totals.impressions}
            hint="Total views across ad slots"
          />
          <StatCard
            icon={MousePointerClick}
            label="Total Clicks"
            value={totals.clicks}
            hint="Direct campaign link clicks"
          />
          <StatCard
            icon={TrendingUp}
            label="Average CTR"
            value={`${totals.impressions ? ((totals.clicks / totals.impressions) * 100).toFixed(1) : 0}%`}
            hint="Click-through rate performance"
          />
          <StatCard
            icon={Megaphone}
            label="Active Creatives"
            value={ads.data?.filter((a) => a.active).length ?? 0}
            hint="Currently running ad placements"
          />
        </div>
      )}

      {/* Main Grid: Page Sections Sidebar + Slot Content */}
      <div className="grid gap-6 xl:grid-cols-[260px_minmax(0,1fr)]">
        {/* Page Sections Sidebar */}
        <aside className="rounded-3xl border border-border/60 bg-card/60 p-4 backdrop-blur-xl shadow-xl h-fit space-y-3">
          <div className="flex items-center gap-2 border-b border-border/50 pb-2.5 px-1">
            <Layers className="size-4 text-primary" />
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              Page Sections
            </p>
          </div>
          <div className="space-y-1">
            {SECTIONS.map((s) => {
              const count = (ads.data ?? []).filter((a) => s.match(a.placement)).length;
              const isActive = section === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => pickSection(s.id)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-bold transition-all duration-200 cursor-pointer active:scale-95",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 scale-[1.02]"
                      : "text-muted-foreground hover:bg-primary/10 hover:text-foreground",
                  )}
                >
                  <span>{s.label}</span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-extrabold",
                      isActive
                        ? "bg-primary-foreground/20 text-primary-foreground"
                        : "bg-primary/10 text-primary",
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Content Area */}
        <div className="space-y-6">
          {/* Sub-placement slot pills */}
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border/60 bg-card/60 p-2 backdrop-blur-md shadow-sm">
            {slots.map((slot) => {
              const isActive = placement === slot.value;
              const count = (ads.data ?? []).filter((a) => a.placement === slot.value).length;
              return (
                <button
                  key={slot.value}
                  type="button"
                  onClick={() => setPlacement(slot.value)}
                  className={cn(
                    "flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all duration-200 cursor-pointer active:scale-95",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 scale-[1.02]"
                      : "text-muted-foreground hover:bg-primary/10 hover:text-foreground",
                  )}
                >
                  <span>{slot.label.replace(/^[^:]+:\s*/, "")}</span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px]",
                      isActive
                        ? "bg-primary-foreground/20 text-primary-foreground"
                        : "bg-primary/10 text-primary",
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Ad Creator Form */}
          <div className="rounded-3xl border border-border/60 bg-card/60 p-6 md:p-8 backdrop-blur-xl shadow-xl space-y-6">
            <div className="flex items-center justify-between border-b border-border/50 pb-4">
              <div className="flex items-center gap-2">
                <Megaphone className="size-4 text-primary" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-primary">
                  Upload Creative to This Slot
                </h3>
              </div>
              <span className="text-xs font-semibold text-muted-foreground">
                Slot: <strong className="text-foreground">{placement}</strong>
              </span>
            </div>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_240px]">
              <div className="space-y-4">
                <Input
                  placeholder="Ad Title (e.g. Prepare a Stronger Application)"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="h-11 rounded-xl border-border/60 bg-background/50 text-sm focus:border-primary"
                />
                <Input
                  placeholder="Destination Link URL (https://example.com/apply)"
                  value={form.link_url}
                  onChange={(e) => setForm({ ...form, link_url: e.target.value })}
                  className="h-11 rounded-xl border-border/60 bg-background/50 text-sm focus:border-primary"
                />
                <Textarea
                  placeholder="Brief description or call-to-action summary..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="min-h-[80px] rounded-xl border-border/60 bg-background/50 text-sm focus:border-primary"
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    placeholder="Phone Contact (optional)"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="h-11 rounded-xl border-border/60 bg-background/50 text-sm focus:border-primary"
                  />
                  <Input
                    placeholder="Email Contact (optional)"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="h-11 rounded-xl border-border/60 bg-background/50 text-sm focus:border-primary"
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-border/60 bg-background/40 px-4 py-2.5 backdrop-blur-md select-none transition-all hover:border-primary/40">
                    <input
                      type="checkbox"
                      checked={form.active}
                      onChange={(e) => setForm({ ...form, active: e.target.checked })}
                      className="size-4 rounded accent-primary text-primary focus:ring-primary"
                    />
                    <span className="text-xs font-semibold text-foreground">
                      Activate immediately on save
                    </span>
                  </label>

                  <Button
                    onClick={() => void createAd()}
                    disabled={!form.title || busy}
                    className="h-11 px-7 rounded-xl bg-primary text-primary-foreground font-bold text-xs shadow-lg shadow-primary/25 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50"
                  >
                    <span>{busy ? "Saving…" : "Save to Section"}</span>
                  </Button>
                </div>
              </div>

              {/* Creative Upload Preview */}
              <div className="relative">
                {form.image_url ? (
                  <div className="group relative overflow-hidden rounded-2xl border border-primary/30 bg-muted/40 shadow-md">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img loading="lazy" decoding="async" src={form.image_url} alt="Creative preview" className="max-h-48 w-full object-cover" />
                    <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/60 opacity-0 backdrop-blur-sm transition-all duration-200 group-hover:opacity-100">
                      <label className="cursor-pointer rounded-xl bg-white/20 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition-all hover:bg-white/30 active:scale-95">
                        Replace
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) void uploadImage(file);
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, image_url: "" })}
                        className="rounded-xl bg-destructive/80 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition-all hover:bg-destructive active:scale-95"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center size-full min-h-[180px] cursor-pointer rounded-2xl border border-dashed border-border/80 bg-background/30 p-6 text-center transition-all hover:border-primary/50 hover:bg-primary/5">
                    <UploadCloud className="size-8 text-primary mb-2" />
                    <p className="text-xs font-bold text-foreground">
                      {uploading ? "Uploading Image…" : "Upload Creative Asset"}
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-1">
                      PNG, JPG or WebP image banner.
                    </p>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void uploadImage(file);
                      }}
                    />
                  </label>
                )}
              </div>
            </div>
          </div>

          {/* Creatives List for Selected Slot */}
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
              <span>
                <strong className="text-foreground">{inSlot.length}</strong> creative{inSlot.length === 1 ? "" : "s"} in this slot ·{" "}
                <strong className="text-foreground">{inSection.length}</strong> in this page section
              </span>
            </div>

            {inSlot.length === 0 && (
              <div className="flex items-center gap-3 rounded-2xl border border-dashed border-border/80 bg-card/40 p-6 text-xs text-muted-foreground backdrop-blur-md">
                <Megaphone className="size-5 text-primary shrink-0" />
                <span>No creatives uploaded to this slot yet. Upload an image banner and save it to display here.</span>
              </div>
            )}

            <div className="grid gap-3">
              {inSlot.map((ad) => (
                <article
                  key={ad.id}
                  className="group relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur-md transition-all duration-300 hover:border-primary/40 hover:shadow-xl hover:shadow-primary/5"
                >
                  <div className="flex items-center gap-4">
                    <div className="relative flex size-16 shrink-0 overflow-hidden rounded-xl bg-muted/60 border border-primary/20">
                      {ad.image_url ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img loading="lazy" decoding="async" src={ad.image_url} alt="" className="size-full object-cover" />
                      ) : (
                        <div className="flex size-full items-center justify-center text-primary">
                          <Megaphone className="size-6" />
                        </div>
                      )}
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-bold text-foreground group-hover:text-primary transition-colors text-sm">
                        {ad.title}
                      </h4>
                      <p className="text-xs text-muted-foreground truncate max-w-sm">
                        {ad.link_url || ad.description || "No destination URL specified"}
                      </p>
                      <div className="flex items-center gap-3 text-[11px] font-semibold text-muted-foreground pt-0.5">
                        <span className="flex items-center gap-1">
                          <Eye className="size-3 text-primary" /> {ad.impressions} views
                        </span>
                        <span className="flex items-center gap-1">
                          <MousePointerClick className="size-3 text-primary" /> {ad.clicks} clicks
                        </span>
                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-primary border border-primary/20">
                          {ad.ctr}% CTR
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 self-end sm:self-center shrink-0">
                    <Button
                      size="sm"
                      variant={ad.active ? "outline" : "primary"}
                      className={cn(
                        "h-8 rounded-xl text-xs font-semibold transition-all",
                        ad.active
                          ? "border-primary/30 bg-primary/10 text-primary hover:bg-primary/20"
                          : "border-border/60 text-muted-foreground hover:text-foreground",
                      )}
                      onClick={async () => {
                        await api(`/admin/ads/${ad.id}`, {
                          method: "PATCH",
                          body: JSON.stringify({ active: !ad.active }),
                        });
                        await qc.invalidateQueries({ queryKey: ["admin-ads"] });
                      }}
                    >
                      {ad.active ? "Active" : "Paused"}
                    </Button>

                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 rounded-xl text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => setPendingDelete(ad)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete this ad creative?"
        body={`“${pendingDelete?.title ?? ""}” will be permanently removed from this slot.`}
        confirmLabel="Delete"
        danger
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (!pendingDelete) return;
          await api(`/admin/ads/${pendingDelete.id}`, { method: "DELETE" });
          setPendingDelete(null);
          await qc.invalidateQueries({ queryKey: ["admin-ads"] });
          toast.success("Ad deleted");
        }}
      />
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: React.ElementType;
  label: string;
  value?: string | number;
  hint?: string;
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card/60 p-5 backdrop-blur-md transition-all duration-300 hover:border-primary/40 hover:shadow-xl hover:shadow-primary/5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</span>
        <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 group-hover:scale-110 transition-transform">
          <Icon className="size-4" />
        </div>
      </div>
      <p className="text-3xl font-extrabold text-foreground tracking-tight">{value ?? 0}</p>
      {hint && <p className="mt-1.5 truncate text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
