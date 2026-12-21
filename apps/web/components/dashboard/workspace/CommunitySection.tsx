"use client";

import { useState } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useAuth } from "@/components/providers/auth-provider";
import { HelpChips, Row } from "@/components/counsellors/CounsellorFields";
import { LoginDetails, type Login } from "@/components/dashboard/admin/LoginDetails";
import { CreatorAvatar } from "@/components/creators/CreatorAvatar";
import { CompactPagination } from "@/components/scholarship/CompactPagination";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CustomSelect } from "@/components/ui/custom-select";
import { Input, Select } from "@/components/ui/input";
import { LabeledSelect } from "@/components/ui/search-field";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

type Member = { id: string; name: string; email: string; avatar: string | null; role: "owner" | "editor"; waiting: boolean; me: boolean };
type Community = { id: string; active: boolean; name: string; bio: string | null; country: string | null; avatar_url: string | null; topics: string[]; audiences: string[]; languages: string[]; canManage: boolean; members: Member[] };
type Change = { id: string; actor_id: string; actor_name: string; action: string; entity: string; title: string; changes: Record<string, [string | null, string | null]> | null; created_at: string };

export function CommunitySection() {
  const { me } = useAuth();
  const teams = me?.communities ?? [];
  const [id, setId] = useState(teams[0]?.id);
  if (!id) return null;
  return (
    <div>
      {teams.length > 1 && (
        <div className="mb-6 flex">
          <LabeledSelect label="Community">
            <CustomSelect value={id} onChange={setId} options={teams.map((t) => ({ label: t.name, value: t.id }))} />
          </LabeledSelect>
        </div>
      )}
      <CommunityPanel key={id} id={id} />
    </div>
  );
}

/** One community's page, team and history. Used by its own team and by site admins. */
export function CommunityPanel({ id }: { id: string }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["community", id], queryFn: () => api<Community>(`/communities/${id}`) });
  if (!q.data) return q.isError ? <p className="dash-panel px-6 py-12 text-center text-sm text-muted-foreground">This community could not be opened.</p> : <Skeleton className="h-96 w-full rounded-xl" />;
  const changed = () => Promise.all([q.refetch(), qc.invalidateQueries({ queryKey: ["community-history", id] }), qc.invalidateQueries({ queryKey: ["creators"] })]);
  return (
    <div className="grid grid-cols-1 gap-4">
      {!q.data.active && <p className="rounded-lg bg-amber/10 px-4 py-3 text-sm text-amber">This community is paused. Its page is hidden and the team cannot post.</p>}
      <Details key={`${q.data.name}${q.data.avatar_url}`} community={q.data} onChanged={changed} />
      <Team community={q.data} onChanged={changed} />
      <History id={id} members={q.data.members} />
    </div>
  );
}

function Details({ community: c, onChanged }: { community: Community; onChanged: () => Promise<unknown> }) {
  const [form, setForm] = useState({ name: c.name, bio: c.bio ?? "", country: c.country ?? "", avatar_url: c.avatar_url ?? "", topics: c.topics, audiences: c.audiences, languages: c.languages });
  const [busy, setBusy] = useState(false);
  const run = async (work: () => Promise<unknown>) => {
    setBusy(true);
    await work().catch((err: Error) => toast.error(err.message));
    setBusy(false);
  };
  if (!c.canManage)
    return (
      <div className="dash-panel flex items-center gap-4 rounded-2xl border border-border bg-card p-5">
        <CreatorAvatar name={c.name} src={c.avatar_url} className="size-14 text-lg" />
        <div>
          <p className="text-lg font-semibold">{c.name}</p>
          <p className="text-sm text-muted-foreground">{c.bio}</p>
        </div>
      </div>
    );
  return (
    <form
      className="dash-panel rounded-2xl border border-border bg-card p-5 sm:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        void run(async () => {
          await api(`/communities/${c.id}`, { method: "PATCH", body: JSON.stringify(form) });
          toast.success("Saved");
          await onChanged();
        });
      }}
    >
      <h2 className="text-base font-semibold">Public page</h2>
      <div className="mt-5 flex items-center gap-4">
        <CreatorAvatar name={form.name} src={form.avatar_url} className="size-16 text-xl" />
        <label className="cursor-pointer text-sm font-medium text-primary underline-offset-4 hover:underline">
          Change logo
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const body = new FormData();
              body.append("file", file);
              void run(async () => {
                const { url } = await api<{ url: string }>("/uploads/image?kind=cover", { method: "POST", body });
                setForm((f) => ({ ...f, avatar_url: url }));
              });
            }}
          />
        </label>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Row label="Name"><Input required maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Row>
        <Row label="Country"><Input maxLength={80} value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} /></Row>
        <Row label="About" wide><Textarea rows={3} maxLength={1000} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></Row>
      </div>
      <div className="mt-6 space-y-5 border-t border-border pt-5">
        <p className="text-sm text-muted-foreground">Students use these to find you on the Counsellors page.</p>
        <HelpChips value={form} onChange={(next) => setForm((f) => ({ ...f, ...next }))} who="Who you help" />
      </div>
      <Button type="submit" className="mt-5" disabled={busy}>{busy ? "Saving…" : "Save page"}</Button>
    </form>
  );
}

function Team({ community: c, onChanged }: { community: Community; onChanged: () => Promise<unknown> }) {
  const { me } = useAuth();
  const [login, setLogin] = useState<Login | null>(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("editor");
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState<Member | null>(null);
  async function run(path: string, init: RequestInit, done: string) {
    setBusy(true);
    try {
      await api(`/communities/${c.id}/members${path}`, init);
      toast.success(done);
      if (init.method === "DELETE" && leaving?.me) return window.location.assign("/dashboard");
      await onChanged();
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="dash-panel rounded-2xl border border-border bg-card p-5 sm:p-6">
      <h2 className="text-base font-semibold">Admins</h2>
      <p className="mt-1 text-sm text-muted-foreground">Everyone signs in with their own account. Owners also manage this page and the team.</p>
      <ul className="mt-4 grid gap-2">
        {c.members.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl bg-canvas px-4 py-3">
            <CreatorAvatar name={m.name} src={m.avatar} className="size-10" />
            <div className="min-w-48 flex-1">
              <p className="font-medium">{m.name}{m.me && " (you)"}</p>
              <p className="text-[13px] text-muted-foreground">{m.email}{m.waiting && " · Has not signed in yet"}</p>
            </div>
            {c.canManage ? (
              <Select aria-label={`Role of ${m.name}`} value={m.role} disabled={busy} className="w-28" onChange={(e) => void run("", { method: "POST", body: JSON.stringify({ email: m.email, role: e.target.value }) }, "Role changed")}>
                <option value="owner">Owner</option>
                <option value="editor">Editor</option>
              </Select>
            ) : (
              <span className="text-sm capitalize text-muted-foreground">{m.role}</span>
            )}
            {m.waiting && me?.isAdmin && (
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  void api<{ login: Login }>(`/admin/onboarding/password/${m.id}`, { method: "POST" })
                    .then((r) => setLogin({ ...r.login, name: m.name }))
                    .catch((err: Error) => toast.error(err.message))
                }
              >
                New password
              </Button>
            )}
            {(c.canManage || m.me) && <Button size="sm" variant="outline" disabled={busy} onClick={() => setLeaving(m)}>{m.me ? "Leave" : "Remove"}</Button>}
          </li>
        ))}
      </ul>
      {c.canManage && (
        <form
          className="mt-4 flex flex-wrap gap-2.5"
          onSubmit={(e) => {
            e.preventDefault();
            void run("", { method: "POST", body: JSON.stringify({ email, role }) }, "Added to the team").then((ok) => ok && setEmail(""));
          }}
        >
          <Input required type="email" aria-label="Email of the new admin" placeholder="Email of the person to add" value={email} onChange={(e) => setEmail(e.target.value)} className="min-w-56 flex-1 sm:max-w-sm" />
          <Select aria-label="Role" value={role} onChange={(e) => setRole(e.target.value)} className="w-28">
            <option value="editor">Editor</option>
            <option value="owner">Owner</option>
          </Select>
          <Button type="submit" disabled={busy}>Add admin</Button>
        </form>
      )}
      <LoginDetails login={login} onClose={() => setLogin(null)} />
      <ConfirmDialog
        open={Boolean(leaving)}
        title={leaving?.me ? `Leave ${c.name}?` : `Remove ${leaving?.name}?`}
        description="What they posted stays, and so does their name in the history."
        confirmLabel={leaving?.me ? "Leave" : "Remove"}
        onCancel={() => setLeaving(null)}
        onConfirm={async () => {
          if (leaving) await run(`/${leaving.id}`, { method: "DELETE" }, leaving.me ? "You left" : "Removed");
          setLeaving(null);
        }}
      />
    </section>
  );
}

const ENTITY: Record<string, string> = { scholarship: "the scholarship", guide: "the guide", opportunity: "the profile opportunity", member: "", community: "the community page" };
const label = (field: string) => field.replace(/_/g, " ").replace(/\burl\b/, "link");

function History({ id, members }: { id: string; members: Member[] }) {
  const [page, setPage] = useState(1);
  const [actor, setActor] = useState("");
  const q = useQuery({
    queryKey: ["community-history", id, page, actor],
    queryFn: () => api<{ items: Change[]; count: number }>(`/communities/${id}/history?page=${page}${actor ? `&actor=${actor}` : ""}`),
    placeholderData: keepPreviousData,
  });
  const items = q.data?.items ?? [];
  return (
    <section className="dash-panel rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">History</h2>
          <p className="mt-1 text-sm text-muted-foreground">Every change to this community. It cannot be edited.</p>
        </div>
        <LabeledSelect label="By">
          <CustomSelect value={actor} onChange={(v) => { setActor(v); setPage(1); }} options={[{ label: "Everyone", value: "" }, ...members.map((m) => ({ label: m.name, value: m.id }))]} />
        </LabeledSelect>
      </div>
      {items.length ? (
        <ol className={cn("mt-4 grid gap-2", q.isPlaceholderData && "opacity-50")}>
          {items.map((c) => (
            <li key={c.id} className="rounded-xl bg-canvas px-4 py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <p className="text-[15px]">
                  <span className="font-semibold">{c.actor_name}</span> {c.entity === "member" && c.action === "edited" ? "changed the role of" : c.action} {ENTITY[c.entity]} <span className="font-medium">{c.title}</span>
                </p>
                <time dateTime={c.created_at} className="text-[13px] text-muted-foreground">{new Date(c.created_at).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</time>
              </div>
              {c.changes && (
                <dl className="mt-2.5 space-y-1.5 text-[13px] leading-relaxed">
                  {Object.entries(c.changes).map(([field, [from, to]]) => (
                    <div key={field} className="grid gap-x-3 sm:grid-cols-[9rem_1fr]">
                      <dt className="capitalize text-muted-foreground">{label(field)}</dt>
                      <dd className="min-w-0 break-words">
                        {from && <del className="text-muted-foreground">{from}</del>} {from && to ? "→ " : ""}{to ?? (from ? "(removed)" : "")}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-4 rounded-xl bg-canvas px-6 py-10 text-center text-sm text-muted-foreground">{q.isLoading ? "Loading…" : "Nothing has changed yet."}</p>
      )}
      <CompactPagination page={page} pages={Math.max(1, Math.ceil((q.data?.count ?? 0) / 20))} onChange={setPage} total={q.data?.count ?? 0} pageSize={20} />
    </section>
  );
}
