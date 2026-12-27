"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { COUNTRIES, FIELDS_OF_STUDY, STUDY_LEVELS } from "@finders/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/components/providers/auth-provider";
import { Camera, Check, KeyRound, ShieldCheck, Trash2, UserRound } from "lucide-react";
import { CreatorAvatar } from "@/components/creators/CreatorAvatar";
import { Chip, Panel } from "@/components/dashboard/kit";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input, Select, Textarea } from "@/components/ui/input";
import { cn } from "@/lib/cn";

import { getAvatarUrl } from "@/lib/url";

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
      toast.success("Saved");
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
      toast.success("Profile photo updated");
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

  const pAvatar = p?.avatar_url;
  const uImage = me?.user.image;
  const rawAvatar =
    pAvatar && !pAvatar.includes("licdn.com")
      ? pAvatar
      : uImage && !uImage.includes("licdn.com")
        ? uImage
        : "";
  const photo = localBlob ? localBlob : getAvatarUrl(rawAvatar, cb);

  const displayName = p?.full_name || me?.user.name || me?.user.email?.split("@")[0] || "You";
  const wanted = [["Your name", form.full_name], ["Your country", form.country], ["Your study level", form.study_level], ["Your field", form.field_of_study], ["A few words about you", form.bio]] as const;
  const filled = wanted.filter(([, v]) => v).length;
  const percent = Math.round((filled / wanted.length) * 100);

  async function resetPassword() {
    setResettingPw(true);
    try {
      const res = await api<{ status?: boolean; message?: string }>("/auth/request-password-reset", { method: "POST", body: JSON.stringify({ email: me!.user.email, redirectTo: `${window.location.origin}/auth/reset` }) });
      if (res.status === false) toast.error(res.message || "The email was not sent.");
      else toast.success("We sent you an email. Open its link to choose a new password.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "The email was not sent.");
    }
    setResettingPw(false);
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <section className="dash-hero flex flex-wrap items-center gap-x-6 gap-y-5 rounded-2xl bg-primary p-5 text-primary-foreground sm:p-6">
        <label className="group relative shrink-0 cursor-pointer rounded-full has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-white">
          <CreatorAvatar name={displayName} src={photo} className="size-24 border-4 border-primary-foreground text-2xl" />
          <span className="absolute -bottom-0.5 -right-0.5 grid size-9 place-items-center rounded-full bg-primary-foreground text-primary shadow-md transition-transform group-hover:scale-110"><Camera className="size-4.5" /><span className="sr-only">Change your photo</span></span>
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && void avatar(e.target.files[0])} />
        </label>
        <div className="min-w-0 flex-1">
          <h2 className="flex flex-wrap items-center gap-2.5 text-xl font-semibold tracking-[-0.02em]">{displayName}{(me?.isAdmin || me?.isManager) && <Chip className="bg-primary-foreground text-primary">{me.isSuperAdmin ? "Super admin" : me.isAdmin ? "Admin" : "Manager"}</Chip>}</h2>
          <p className="mt-0.5 truncate text-sm text-primary-foreground/90">{me?.user.email}</p>
        </div>
        <div className="w-full sm:w-72">
          <p className="flex justify-between text-sm"><span>Filled in</span><span className="font-semibold tabular-nums">{percent}%</span></p>
          <div role="progressbar" aria-label="Profile filled in" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="mt-2 h-2 overflow-hidden rounded-full bg-primary-foreground/25"><div className="h-full rounded-full bg-primary-foreground transition-[width] duration-500" style={{ width: `${percent}%` }} /></div>
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="grid grid-cols-1 gap-4">
          <Panel icon={UserRound} title="About you" note="We use this to show you scholarships that fit.">
            <form onSubmit={(e) => { e.preventDefault(); void save(); }}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" wide><Input value={form.full_name} maxLength={120} autoComplete="name" onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></Field>
                <Field label="Where you live"><Select value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })}><option value="">Choose a country</option>{COUNTRIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
                <Field label="Study level"><Select value={form.study_level} onChange={(e) => setForm({ ...form, study_level: e.target.value })}><option value="">Choose a level</option>{STUDY_LEVELS.map((c) => <option key={c}>{c}</option>)}</Select></Field>
                <Field label="Field of study" wide><Select value={form.field_of_study} onChange={(e) => setForm({ ...form, field_of_study: e.target.value })}><option value="">Choose a field</option>{FIELDS_OF_STUDY.map((c) => <option key={c}>{c}</option>)}</Select></Field>
                <Field label="A few words about you" wide><Textarea value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="What you studied, what you do now, and what you want next" className="min-h-28" /></Field>
              </div>
              <Button type="submit" className="mt-5" disabled={saving}>{saving ? "Saving\u2026" : "Save"}</Button>
            </form>
          </Panel>
          <LinkedInConnectCard form={form} setForm={setForm} me={me} refresh={refresh} />
        </div>

        <div className="grid grid-cols-1 gap-4">
          {filled < wanted.length && (
            <Panel title="Still missing">
              <ul className="space-y-2.5 text-sm">
                {wanted.map(([label, v]) => <li key={label} className={cn("flex items-center gap-3", v && "text-muted-foreground")}><span className={cn("grid size-6 shrink-0 place-items-center rounded-full", v ? "bg-emerald text-white dark:text-[#06281b]" : "border-2 border-dashed border-input")}>{v && <Check className="size-3.5" strokeWidth={3} />}</span>{label}</li>)}
              </ul>
            </Panel>
          )}
          <Panel icon={ShieldCheck} title="Your account">
            <p className="truncate text-sm font-medium">{me?.user.email}</p>
            <p className="mt-2"><Chip tone={me?.user.emailVerified ? "good" : "wait"}>{me?.user.emailVerified ? "Email confirmed" : "Email not confirmed"}</Chip></p>
            <div className="mt-5 grid gap-2.5 border-t border-border pt-5">
              <Button variant="outline" className="justify-start" disabled={resettingPw} onClick={() => void resetPassword()}><KeyRound className="size-4" /> {resettingPw ? "Sending\u2026" : "Change password"}</Button>
              <Button variant="ghost" className="justify-start text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => setConfirmDelete(true)}><Trash2 className="size-4" /> Delete my account</Button>
            </div>
          </Panel>
        </div>
      </div>
      <ConfirmDialog open={confirmDelete} busy={deleting} title="Delete your account?" body="Your profile, saved scholarships, applications and messages are gone for good. You cannot undo this." confirmLabel="Delete my account" onCancel={() => setConfirmDelete(false)} onConfirm={deleteAccount} />
    </div>
  );
}

const Field = ({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) => <label className={cn("block", wide && "sm:col-span-2")}><span className="mb-1.5 block text-sm font-medium">{label}</span>{children}</label>;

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
      toast.success("LinkedIn account connected and profile updated.");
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
      toast.error("LinkedIn is not switched on yet.");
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
      toast.success("LinkedIn read again.");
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

  useEffect(() => {
    setImgError(false);
  }, [avatar]);

  return (
    <Panel
      title={<span className="flex items-center gap-3"><span aria-hidden className="grid size-10 place-items-center rounded-xl bg-[#0A66C2] text-lg font-bold text-white">in</span> LinkedIn {isConnected && <Chip tone="good">Connected</Chip>}</span>}
      action={isConnected ? (
        <div className="flex gap-2.5">
          <Button type="button" variant="outline" disabled={resyncing} onClick={() => void handleResync()}>{resyncing ? "Reading\u2026" : "Read it again"}</Button>
          <Button type="button" variant="outline" disabled={disconnecting} onClick={() => void handleDisconnect()}>{disconnecting ? "Disconnecting\u2026" : "Disconnect"}</Button>
        </div>
      ) : undefined}
    >
      {isConnected ? (
        <div className="flex items-center gap-4 rounded-xl bg-canvas p-4">
          <CreatorAvatar name={displayName} src={imgError ? null : avatar} className="size-12" />
          <div className="min-w-0"><p className="truncate text-[15px] font-semibold">{displayName}</p><p className="truncate text-[13px] text-muted-foreground">{email}{connection?.connectedAt ? `. Since ${new Date(connection.connectedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}` : ""}</p></div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-canvas p-4">
          <p className="max-w-lg text-sm leading-relaxed text-muted-foreground">{oauthReady ? "Connect it and the advisor knows your name, photo and email from there. We never see your password." : "This is not switched on yet."}</p>
          {/* Usable at once: it only goes to LinkedIn. The status check can finish meanwhile. */}
          <Button type="button" disabled={!oauthReady} onClick={handleConnect} className="bg-[#0A66C2] text-white hover:bg-[#084e96]">Connect LinkedIn</Button>
        </div>
      )}
      {isConnected && <p className="mt-3 text-[13px] text-muted-foreground">LinkedIn shares only your name, photo and email with us, not your work history.</p>}
    </Panel>
  );
}
