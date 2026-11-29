"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { COUNTRIES, FIELDS_OF_STUDY, STUDY_LEVELS } from "@finders/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/components/providers/auth-provider";
import { Camera, CheckCircle2, Crown, Trash2, KeyRound, User, Globe, GraduationCap, ShieldCheck, Sparkles, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/cn";

import { getAvatarUrl } from "@/lib/url";

import { UserAiKnowledgeEditor } from "@/components/dashboard/ai/UserAiKnowledgeEditor";

const CB_KEY = "avatar_cb";

function getStoredCb() {
  if (typeof window === "undefined") return "";
  return sessionStorage.getItem(CB_KEY) ?? "";
}

export function ProfileSection() {
  const { me, refresh, signOut } = useAuth();
  const p = me?.profile;
  const [form, setForm] = useState({
    full_name: p?.full_name ?? "",
    country: p?.country ?? "",
    study_level: p?.study_level ?? "",
    field_of_study: p?.field_of_study ?? "",
    bio: p?.bio ?? "",
    linkedin_url: p?.linkedin_url ?? "",
    linkedin_headline: p?.linkedin_headline ?? "",
    linkedin_summary: p?.linkedin_summary ?? "",
    linkedin_experience: p?.linkedin_experience ?? "",
    linkedin_education: p?.linkedin_education ?? "",
    linkedin_skills: p?.linkedin_skills ?? "",
    linkedin_connected: p?.linkedin_connected ?? false,
  });
  const [saving, setSaving] = useState(false);
  const [cb, setCb] = useState(getStoredCb);
  const [localBlob, setLocalBlob] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [resettingPw, setResettingPw] = useState(false);

  async function save() {
    setSaving(true);
    try {
      await api("/me/profile", { method: "PATCH", body: JSON.stringify(form) });
      refresh();
      toast.success("Profile & LinkedIn settings updated successfully ✓");
    } finally {
      setSaving(false);
    }
  }

  async function avatar(file: File) {
    const blob = URL.createObjectURL(file);
    setLocalBlob(blob);
    const fd = new FormData();
    fd.append("file", file);
    try {
      await api<{ avatar_url: string }>("/me/avatar", { method: "POST", body: fd });
      const newCb = String(Date.now());
      sessionStorage.getItem(CB_KEY);
      sessionStorage.setItem(CB_KEY, newCb);
      setCb(newCb);
      setLocalBlob(null);
      window.dispatchEvent(new StorageEvent("storage", { key: CB_KEY, newValue: newCb }));
      await refresh();
      toast.success("Profile photo updated ✓");
    } catch (err) {
      setLocalBlob(null);
      toast.error(err instanceof Error ? err.message : "Upload failed");
    }
  }

  async function deleteAccount() {
    setDeleting(true);
    try {
      await api("/me", { method: "DELETE" });
      toast.success("Account deleted");
      await signOut();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete account");
      setDeleting(false);
    }
  }

  const [heroImgErr, setHeroImgErr] = useState(false);

  const pAvatar = p?.avatar_url;
  const uImage = me?.user.image;
  const rawAvatar =
    pAvatar && !pAvatar.includes("licdn.com")
      ? pAvatar
      : uImage && !uImage.includes("licdn.com")
        ? uImage
        : "";
  const photo = localBlob ? localBlob : getAvatarUrl(rawAvatar, cb);

  useEffect(() => {
    setHeroImgErr(false);
  }, [photo]);

  const displayName = p?.full_name || me?.user.name || me?.user.email?.split("@")[0] || "User";
  const initials = displayName.slice(0, 2).toUpperCase();

  const fields = [form.full_name, form.country, form.study_level, form.field_of_study, form.bio];
  const filled = fields.filter(Boolean).length;
  const pct = Math.round((filled / fields.length) * 100);

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">

      {/* ── LEFT COLUMN: 3 Master Slates ── */}
      <div className="grid gap-6">

        {/* SLATE 1: Personal Details & Avatar Master Slate */}
        <div className="dash-panel rounded-3xl border border-border bg-card/70 backdrop-blur-md p-6 shadow-xl space-y-6">
          {/* Top Avatar Hero Header */}
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
            <label className="group relative size-28 shrink-0 cursor-pointer overflow-hidden rounded-2xl border-2 border-primary/30 bg-primary/5 ring-4 ring-primary/10 transition-all duration-300 active:scale-95 hover:border-primary hover:ring-primary/20 shadow-md">
              {photo && !heroImgErr ? (
                <img
                  key={photo}
                  src={photo}
                  alt=""
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgErr(true)}
                  className="size-full object-cover"
                />
              ) : (
                <div className="relative grid size-full place-items-center overflow-hidden bg-gradient-to-tr from-emerald-700 via-teal-600 to-cyan-500 shadow-inner">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.25),transparent_70%)]" />
                  <span className="font-display text-3xl font-black text-white drop-shadow-md tracking-wider relative z-10">
                    {initials}
                  </span>
                </div>
              )}
              <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/60 opacity-0 backdrop-blur-sm transition-all duration-300 group-hover:opacity-100">
                <Camera className="size-6 text-white" />
                <span className="text-xs font-bold text-white">Change</span>
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && void avatar(e.target.files[0])}
              />
            </label>

            <div className="flex-1 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground">{displayName}</h2>
                {me?.isSuperAdmin ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/40 bg-purple-500/10 px-3 py-1 text-xs font-black tracking-wide text-purple-700 dark:bg-purple-500/20 dark:text-purple-300 dark:border-purple-500/40 shadow-xs backdrop-blur-xs">
                    <Sparkles className="size-3.5 fill-purple-500/30 text-purple-600 dark:text-purple-300" />
                    SUPER ADMIN
                  </span>
                ) : me?.isAdmin ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-bold tracking-wide text-amber-800 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/40 shadow-xs">
                    <Crown className="size-3.5 text-amber-600 dark:text-amber-400" />
                    ADMIN
                  </span>
                ) : me?.isManager ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-xs font-bold tracking-wide text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/40 shadow-xs">
                    <ShieldCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                    MANAGER
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-sm font-medium text-muted-foreground">{me?.user.email}</p>

              {/* Progress bar */}
              <div className="mt-4 max-w-md">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Profile completion</span>
                  <span className="text-xs font-extrabold text-primary">{pct}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-700"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-border/40" />

          {/* Bottom Personal Details Form */}
          <div className="space-y-5">
            <div className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
                <User className="size-4" />
              </span>
              <div>
                <h3 className="font-display text-base font-extrabold text-foreground">Personal Details</h3>
                <p className="text-xs text-muted-foreground">Manage your personal information and application preferences</p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Full name" className="sm:col-span-2">
                <Input
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder="Your full name"
                  className="h-11 rounded-xl"
                />
              </Field>

              <Field label="Country of Residence">
                <Select value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="h-11 rounded-xl">
                  <option value="">Select country</option>
                  {COUNTRIES.map((c) => <option key={c}>{c}</option>)}
                </Select>
              </Field>

              <Field label="Target Study Level">
                <Select value={form.study_level} onChange={(e) => setForm({ ...form, study_level: e.target.value })} className="h-11 rounded-xl">
                  <option value="">Select level</option>
                  {STUDY_LEVELS.map((c) => <option key={c}>{c}</option>)}
                </Select>
              </Field>

              <Field label="Primary Field of Study" className="sm:col-span-2">
                <Select value={form.field_of_study} onChange={(e) => setForm({ ...form, field_of_study: e.target.value })} className="h-11 rounded-xl">
                  <option value="">Select field of study</option>
                  {FIELDS_OF_STUDY.map((c) => <option key={c}>{c}</option>)}
                </Select>
              </Field>

              <Field label="Bio / Executive Summary" className="sm:col-span-2">
                <Textarea
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  placeholder="Share a short bio or academic background summary…"
                  className="min-h-[110px] rounded-xl"
                />
              </Field>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                onClick={() => void save()}
                disabled={saving}
                className="h-11 px-8 rounded-xl font-bold shadow-md shadow-primary/20 transition-all active:scale-[0.98]"
              >
                {saving ? "Saving…" : "Save Profile Details"}
              </Button>
            </div>
          </div>
        </div>

        {/* SLATE 2: LinkedIn Professional Integration Card */}
        <LinkedInConnectCard
          form={form}
          setForm={setForm}
          me={me}
          refresh={refresh}
        />

        {/* SLATE 3: User Private AI Knowledge Base & Rules Component */}
        <UserAiKnowledgeEditor />

      </div>

      {/* ── RIGHT COLUMN: Account Details ── */}
      <div className="grid gap-6">
        <div className="dash-panel overflow-hidden border border-border bg-card p-0 shadow-sm text-sm">
          <div className="flex items-center gap-2 border-b border-border/50 px-5 py-4">
            <span className="grid size-8 place-items-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
              <ShieldCheck className="size-4" />
            </span>
            <p className="font-display text-sm font-extrabold text-foreground">Account Details</p>
          </div>

          <dl className="divide-y divide-border/40">
            <AccountRow icon={Mail} k="Email" v={me?.user.email} />
            <AccountRow
              icon={CheckCircle2}
              k="Verified"
              v={me?.user.emailVerified ? "✓ Verified" : "Not verified"}
              highlight={me?.user.emailVerified}
            />
            <AccountRow icon={User} k="Given name" v={p?.given_name || me?.user.givenName} />
            <AccountRow icon={User} k="Family name" v={p?.family_name || me?.user.familyName} />
            <AccountRow icon={Globe} k="Locale" v={p?.locale || me?.user.locale} />
            <AccountRow icon={Globe} k="Domain" v={p?.hosted_domain || me?.user.hostedDomain} />
          </dl>

          <div className="flex flex-col gap-3 border-t border-border/50 px-5 py-4">
            {/* Reset Password */}
            <Button
              size="sm"
              variant="outline"
              className="h-10 w-full justify-start gap-2 rounded-xl border-border bg-background text-foreground transition-all hover:border-primary/40 hover:bg-primary/5 active:scale-95"
              disabled={resettingPw}
              onClick={async () => {
                setResettingPw(true);
                try {
                  const res = await api<{ status?: boolean; message?: string }>("/auth/request-password-reset", {
                    method: "POST",
                    body: JSON.stringify({
                      email: me!.user.email,
                      redirectTo: `${window.location.origin}/auth/reset`,
                    }),
                  });
                  if (res.status === false) {
                    toast.error(res.message || "Could not send reset email");
                  } else {
                    toast.success("Password reset email sent — check your inbox");
                  }
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Failed to send reset email");
                } finally {
                  setResettingPw(false);
                }
              }}
            >
              {resettingPw ? (
                <span className="size-3.5 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
              ) : (
                <KeyRound className="size-3.5 text-primary" />
              )}
              {resettingPw ? "Sending Link…" : "Reset Password"}
            </Button>

            {/* Delete Account */}
            {!confirmDelete ? (
              <Button
                size="sm"
                variant="outline"
                className="h-10 w-full justify-start gap-2 rounded-xl border-destructive/30 bg-destructive/10 text-destructive transition-all hover:bg-destructive hover:text-white active:scale-95"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="size-3.5" />
                Delete Account
              </Button>
            ) : (
              <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-xs">
                <p className="mb-3 font-semibold text-destructive">This will permanently delete your account. This action cannot be undone.</p>
                <div className="flex gap-2">
                  <button
                    onClick={() => void deleteAccount()}
                    disabled={deleting}
                    className="flex-1 rounded-lg bg-destructive px-3 py-2 font-bold text-white transition-all active:scale-95 hover:bg-destructive/80 disabled:opacity-50"
                  >
                    {deleting ? "Deleting…" : "Confirm Delete"}
                  </button>
                  <button
                    onClick={() => setConfirmDelete(false)}
                    className="flex-1 rounded-lg border border-border bg-background px-3 py-2 font-bold transition-all active:scale-95 hover:bg-muted"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

function AccountRow({ icon: Icon, k, v, highlight }: { icon?: typeof Mail; k: string; v?: string | null; highlight?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-3 transition-colors hover:bg-muted/40">
      <dt className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
        {Icon && <Icon className="size-3.5 text-muted-foreground/70" />}
        {k}
      </dt>
      <dd className="truncate text-right font-medium">
        {highlight ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">
            {v}
          </span>
        ) : (
          <span className="text-xs font-bold text-foreground">{v || "Not set"}</span>
        )}
      </dd>
    </div>
  );
}

function LinkedInConnectCard({
  form,
  setForm,
  me,
  refresh,
}: {
  form: any;
  setForm: any;
  me: any;
  refresh: () => Promise<void>;
}) {
  const [loading, setLoading] = useState(true);
  const [resyncing, setResyncing] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [statusData, setStatusData] = useState<{
    connected: boolean;
    oauthConfigured?: boolean;
    connection?: any;
    snapshot?: any;
  } | null>(null);

  const fetchStatus = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api<{
        connected: boolean;
        oauthConfigured?: boolean;
        connection?: any;
        snapshot?: any;
      }>("/linkedin/status");
      setStatusData(res);
      setForm((prev: any) => ({ ...prev, linkedin_connected: res.connected }));
    } catch {
      setStatusData({ connected: false });
    } finally {
      setLoading(false);
    }
  }, [setForm]);

  useEffect(() => {
    void fetchStatus();
  }, [fetchStatus]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    const success = url.searchParams.get("linkedin");
    const error = url.searchParams.get("linkedin_error");

    if (success === "success") {
      toast.success("LinkedIn account connected and profile synchronized! ✓");
      url.searchParams.delete("linkedin");
      window.history.replaceState({}, "", url.pathname + (url.search ? url.search : ""));
      void refresh();
      void fetchStatus();
    } else if (error) {
      toast.error(`LinkedIn Connection Error: ${decodeURIComponent(error)}`);
      url.searchParams.delete("linkedin_error");
      window.history.replaceState({}, "", url.pathname + (url.search ? url.search : ""));
    }
  }, [refresh, fetchStatus]);

  const handleConnect = () => {
    if (!me?.user?.id) {
      toast.error("Please log in first to connect your LinkedIn account.");
      return;
    }
    if (statusData?.oauthConfigured === false) {
      toast.error("LinkedIn OAuth is not configured on the server. Add LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET.");
      return;
    }
    window.location.href = `/api/linkedin?userId=${encodeURIComponent(me.user.id)}`;
  };

  const handleResync = async () => {
    try {
      setResyncing(true);
      await api("/linkedin/import", { method: "POST" });
      await refresh();
      await fetchStatus();
      toast.success("LinkedIn profile claims re-synchronized successfully! ✓");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Re-sync failed");
    } finally {
      setResyncing(false);
    }
  };

  const handleDisconnect = async () => {
    try {
      setDisconnecting(true);
      await api("/linkedin/disconnect", { method: "DELETE" });
      setForm((prev: any) => ({ ...prev, linkedin_connected: false }));
      setStatusData({ connected: false });
      await refresh();
      toast.info("LinkedIn account disconnected.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Disconnect failed");
    } finally {
      setDisconnecting(false);
    }
  };

  const isConnected = Boolean(statusData?.connected);
  const oauthReady = statusData?.oauthConfigured !== false;
  const snapshot = statusData?.snapshot;
  const connection = statusData?.connection;

  const displayName = snapshot?.name ||
    [snapshot?.given_name, snapshot?.family_name].filter(Boolean).join(" ") ||
    me?.profile?.full_name ||
    me?.user?.name ||
    "LinkedIn Member";

  const email = snapshot?.email || me?.user?.email;
  const rawAvatar =
    snapshot?.picture ||
    snapshot?.pictureUrl ||
    snapshot?.avatar ||
    snapshot?.profile_picture ||
    (typeof snapshot?.profilePicture === "string" ? snapshot.profilePicture : null) ||
    connection?.profileSnapshot?.picture;
  const avatar = getAvatarUrl(rawAvatar);
  const sub = snapshot?.sub || connection?.linkedinSubject;
  const initials = displayName.slice(0, 2).toUpperCase();

  useEffect(() => {
    setImgError(false);
  }, [avatar]);

  return (
    <div className="dash-panel border border-[#0A66C2]/30 bg-card/60 backdrop-blur-md p-6 shadow-xl shadow-[#0A66C2]/5 space-y-6 rounded-3xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/50 pb-5">
        <div className="flex items-center gap-3.5">
          <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#0A66C2] to-[#004182] text-white font-black text-xl shadow-lg shadow-[#0A66C2]/25 ring-2 ring-[#0A66C2]/30">
            in
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h3 className="font-display text-base font-extrabold tracking-tight text-foreground">LinkedIn OAuth 2.0 Integration</h3>
              {isConnected ? (
                <span className="rounded-full bg-primary/15 border border-primary/40 px-3 py-0.5 text-[10px] font-extrabold text-primary flex items-center gap-1.5 shadow-xs">
                  <span className="size-1.5 rounded-full bg-primary animate-pulse" />
                  Connected & Authorized
                </span>
              ) : (
                <span className="rounded-full bg-muted border border-border px-2.5 py-0.5 text-[10px] font-bold text-muted-foreground">
                  Not Connected
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {isConnected
                ? "Official OpenID Connect profile claims are active and integrated into Gemini AI Advisor."
                : oauthReady
                  ? "Connect your official LinkedIn account via OpenID Connect to verify your identity and power AI applications."
                  : "LinkedIn OAuth is not configured on the API. Set LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET on the server."}
            </p>
          </div>
        </div>

        {!isConnected ? (
          <Button
            type="button"
            onClick={handleConnect}
            disabled={!oauthReady}
            className="h-11 px-6 rounded-2xl font-bold bg-gradient-to-r from-[#0A66C2] to-[#0052a3] hover:from-[#084e96] hover:to-[#004182] text-white shadow-lg shadow-[#0A66C2]/25 transition-all active:scale-95 text-xs flex items-center gap-2 disabled:opacity-60"
          >
            <span>Connect LinkedIn Account</span>
            <Globe className="size-4" />
          </Button>
        ) : (
          <div className="flex items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={resyncing}
              onClick={() => void handleResync()}
              className="h-10 rounded-xl text-xs font-bold border-border/80 hover:bg-muted/80"
            >
              {resyncing ? "Re-syncing…" : "Re-sync Profile Data"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disconnecting}
              onClick={() => void handleDisconnect()}
              className="h-10 rounded-xl text-xs font-bold text-destructive border-destructive/30 hover:bg-destructive/10"
            >
              {disconnecting ? "Disconnecting…" : "Disconnect"}
            </Button>
          </div>
        )}
      </div>

      {/* Connected View */}
      {isConnected ? (
        <div className="space-y-5">
          <div className="rounded-2xl border border-primary/30 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="relative size-14 shrink-0 rounded-2xl border-2 border-[#0A66C2] bg-[#0A66C2]/10 overflow-hidden grid place-items-center font-extrabold text-[#0A66C2] text-lg shadow-md ring-4 ring-[#0A66C2]/15">
                {avatar && !imgError ? (
                  <img
                    src={avatar}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="size-full object-cover"
                  />
                ) : (
                  <span className="grid size-full place-items-center bg-gradient-to-br from-[#0A66C2] to-[#004182] text-white font-display text-base font-black tracking-wider shadow-inner">
                    {initials}
                  </span>
                )}
                <span className="absolute -bottom-1 -right-1 grid size-5.5 place-items-center rounded-full bg-[#0A66C2] text-white text-[10px] font-black border-2 border-background shadow-xs">
                  in
                </span>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h4 className="font-extrabold text-base tracking-tight text-foreground">{displayName}</h4>
                  <span className="rounded-full bg-primary/20 border border-primary/40 px-2 py-0.5 text-[10px] font-extrabold text-primary">
                    ✓ OpenID Verified
                  </span>
                </div>
                {email && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5 font-medium">
                    <Mail className="size-3.5 text-primary" />
                    <span>{email}</span>
                  </p>
                )}
                {sub && (
                  <div className="inline-flex items-center gap-1 rounded-md bg-muted/60 px-2 py-0.5 text-[10px] font-mono text-muted-foreground border border-border/50">
                    <span>Subject ID:</span>
                    <span className="font-bold text-foreground">{sub}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="text-left sm:text-right border-t sm:border-t-0 border-border/40 pt-4 sm:pt-0">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block">
                AI Knowledge Status
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-primary mt-1 bg-primary/10 border border-primary/30 px-3 py-1 rounded-full">
                <span className="size-2 rounded-full bg-primary animate-pulse" />
                Synced to Gemini AI (Priority 2)
              </span>
              {connection?.connectedAt && (
                <span className="text-[11px] text-muted-foreground block mt-1.5 font-medium">
                  Connected: {new Date(connection.connectedAt).toLocaleDateString()}
                </span>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-border/60 bg-card/40 p-4 space-y-2 text-xs backdrop-blur-xs">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-primary" />
              <span>OpenID Permitted Claims & Scope Note</span>
            </span>
            <p className="text-muted-foreground leading-relaxed">
              Finders authenticates via LinkedIn&apos;s standard OpenID Connect scope permissions (<code>openid</code>, <code>profile</code>, <code>email</code>). Your identity claims are verified and integrated into Gemini AI Advisor. Note: Extended LinkedIn fields (such as complete work history or external recommendations) require specialized LinkedIn Enterprise product approval.
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-border/60 bg-muted/20 p-6 flex flex-col sm:flex-row items-center justify-between gap-5">
          <div>
            <h4 className="text-xs font-black uppercase tracking-wider text-foreground">Authenticate via LinkedIn OAuth 2.0</h4>
            <p className="text-xs text-muted-foreground mt-1 max-w-xl leading-relaxed">
              Sign in with your official LinkedIn account to grant Finders access to your OpenID profile claims. The authorization flow securely connects your account on the server without exposing secrets.
            </p>
          </div>
          <Button
            type="button"
            onClick={handleConnect}
            disabled={!oauthReady}
            className="h-11 px-6 rounded-2xl font-bold bg-gradient-to-r from-[#0A66C2] to-[#0052a3] hover:from-[#084e96] hover:to-[#004182] text-white shrink-0 text-xs shadow-lg shadow-[#0A66C2]/25 flex items-center gap-2 disabled:opacity-60"
          >
            <span>Authorize & Connect</span>
            <Globe className="size-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
