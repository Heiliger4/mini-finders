"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CircleHelp, Clock, Inbox, Plus, UserRound, UsersRound } from "lucide-react";
import { toast } from "sonner";
import type { CounsellorFields } from "@finders/shared";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { CreatorAvatar } from "@/components/creators/CreatorAvatar";
import { BLANK_COUNSELLOR, CounsellorFieldset, Row } from "@/components/counsellors/CounsellorFields";
import { CounsellorApplications } from "@/components/dashboard/admin/CounsellorApplications";
import { LoginDetails, type Login } from "@/components/dashboard/admin/LoginDetails";
import { CommunityPanel } from "@/components/dashboard/workspace/CommunitySection";
import { Band, ON_BLUE, Panel } from "@/components/dashboard/kit";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

type Person = { id: string; name: string; email: string | null; avatar: string | null; posts: number; waiting: boolean };
type Data = {
  communities: (Person & { active: boolean; members: number })[];
  counsellors: (Person & { active: boolean; headline: string })[];
  unsorted: Person[];
};
type Kind = "individual" | "community";

const KINDS = [
  { id: "individual", icon: UserRound, title: "Individual", body: "One person, who is the counsellor. Students book them and send them messages." },
  { id: "community", icon: UsersRound, title: "Community", body: "Posts scholarships and guides. It can have several admins, with a history of who changed what." },
] as const;

export function OnboardingSection() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["onboarding"], queryFn: () => api<Data>("/admin/onboarding") });
  const [adding, setAdding] = useState(false);
  const [sorting, setSorting] = useState<Person | null>(null);
  const [viewing, setViewing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [login, setLogin] = useState<Login | null>(null);
  const refresh = () => Promise.all([q.refetch(), qc.invalidateQueries({ queryKey: ["creators"] }), qc.invalidateQueries({ queryKey: ["counsellor-applications"] })]);

  async function act(path: string, init: RequestInit, done: string, name = "") {
    setBusy(true);
    try {
      const made = (await api<{ login?: Login }>(path, init)).login;
      if (made) setLogin({ ...made, name });
      toast.success(done);
      await refresh();
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save");
      return false;
    } finally {
      setBusy(false);
    }
  }

  if (viewing)
    return (
      <div>
        <button type="button" onClick={() => { setViewing(null); void refresh(); }} className="mb-5 inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Counsellors &amp; communities
        </button>
        <CommunityPanel id={viewing} />
      </div>
    );
  if (!q.data) return q.isError ? <Empty>We couldn&apos;t load this page. Refresh to try again.</Empty> : <Skeleton className="h-96 w-full rounded-xl" />;
  const { communities, counsellors, unsorted } = q.data;
  const toggle = (kind: Kind, p: Person & { active: boolean }) => (
    <Button size="sm" variant="outline" disabled={busy} onClick={() => void act(`/admin/onboarding/${kind}/${p.id}`, { method: "PATCH", body: JSON.stringify({ active: !p.active }) }, p.active ? `${p.name} is paused` : `${p.name} is active again`)}>
      {p.active ? "Pause" : "Activate"}
    </Button>
  );

  return (
    <div className="grid grid-cols-1 gap-4">
      <Band
        title="Counsellors and communities"
        note="The people who help students, and the teams who post."
        action={<Button className={ON_BLUE} onClick={() => setAdding(true)}><Plus className="size-4" /> Add someone</Button>}
        facts={[
          { icon: UserRound, label: "Counsellors", value: String(counsellors.length), on: counsellors.length > 0 },
          { icon: UsersRound, label: "Communities", value: String(communities.length), on: communities.length > 0 },
          { icon: Clock, label: "Not signed in yet", value: String(counsellors.filter((p) => p.waiting).length), on: counsellors.some((p) => p.waiting) },
          ...(unsorted.length > 0 ? [{ icon: CircleHelp, label: "Old accounts to move", value: String(unsorted.length), on: true }] : []),
        ]}
      />
      <Panel icon={Inbox} title="Applications" note="Sent from the Become a counsellor page. If you approve one, they become an individual counsellor."><CounsellorApplications /></Panel>

      {unsorted.length > 0 && (
        <Group title="Old accounts to move" note="Every account that posts is now a community or an individual. These joined before that. Their posts and followers move with them.">
          {unsorted.map((p) => (
            <Line key={p.id} person={p} detail={`${p.email} · ${p.posts} posts`}>
              <Button size="sm" variant="outline" disabled={busy} onClick={() => setSorting(p)}>Make individual</Button>
              <Button size="sm" disabled={busy} onClick={() => void act(`/admin/onboarding/sort/${p.id}/community`, { method: "POST" }, `${p.name} is now a community`)}>Make it a community</Button>
            </Line>
          ))}
        </Group>
      )}

      <Group title="Communities" empty="No communities yet.">
        {communities.map((p) => (
          <Line key={p.id} person={p} paused={!p.active} detail={`${p.members} ${p.members === 1 ? "admin" : "admins"} · ${p.posts} posts`}>
            <Button size="sm" variant="outline" onClick={() => setViewing(p.id)}>Team and history</Button>
            {toggle("community", p)}
          </Line>
        ))}
      </Group>

      <Group title="Individual counsellors" empty="No counsellors yet.">
        {counsellors.map((p) => (
          <Line key={p.id} person={p} paused={!p.active} detail={p.waiting ? `${p.email} · Has not signed in yet` : p.headline}>
            <Link href={`/counsellors/${p.id}`} className="text-sm font-medium text-primary underline-offset-4 hover:underline">{p.active ? "View page" : ""}</Link>
            {p.waiting && (
              <Button size="sm" variant="outline" disabled={busy} onClick={() => void act(`/admin/onboarding/password/${p.id}`, { method: "POST" }, "The old temporary password no longer works", p.name)}>
                New password
              </Button>
            )}
            {toggle("individual", p)}
          </Line>
        ))}
      </Group>

      <LoginDetails login={login} onClose={() => setLogin(null)} />
      {adding && <OnboardDialog busy={busy} onClose={() => setAdding(false)} onSave={act} />}
      <Dialog open={Boolean(sorting)} onOpenChange={() => setSorting(null)} wide>
        <DialogContent>
          <h2 className="text-lg font-semibold">What is {sorting?.name}?</h2>
          <Choose
            disabled={busy}
            onPick={async (kind) => {
              if (sorting && (await act(`/admin/onboarding/sort/${sorting.id}/${kind}`, { method: "POST" }, `${sorting.name} is now ${kind === "community" ? "a community" : "an individual counsellor"}`))) setSorting(null);
            }}
          />
          <p className="mt-4 text-[13px] leading-relaxed text-muted-foreground">
            As a community, all {sorting?.posts} posts and the followers stay with it, and this person becomes its first owner. As an individual, they stop posting, and their page stays hidden until they choose their topics.
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function OnboardDialog({ busy, onClose, onSave }: { busy: boolean; onClose: () => void; onSave: (path: string, init: RequestInit, done: string, name?: string) => Promise<boolean> }) {
  const [kind, setKind] = useState<Kind | null>(null);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [community, setCommunity] = useState({ name: "", bio: "", country: "Ethiopia" });
  const [fields, setFields] = useState<CounsellorFields>(BLANK_COUNSELLOR);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const ok =
      kind === "community"
        ? await onSave("/admin/onboarding/community", { method: "POST", body: JSON.stringify({ ...community, owner_email: email, owner_name: name }) }, `${community.name} is ready`, name)
        : await onSave("/admin/onboarding/individual", { method: "POST", body: JSON.stringify({ ...fields, email, name }) }, "The counsellor is live", name);
    if (ok) onClose();
  }

  return (
    <Dialog open onOpenChange={onClose} wide>
      <DialogContent className="max-h-[calc(100dvh-3rem)] overflow-y-auto">
        {!kind ? (
          <>
            <h2 className="text-lg font-semibold">Who are you onboarding?</h2>
            <Choose onPick={setKind} />
          </>
        ) : (
          <form onSubmit={save}>
            <button type="button" onClick={() => setKind(null)} className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
              <ArrowLeft className="size-4" /> Back
            </button>
            <h2 className="mt-3 text-lg font-semibold">{kind === "community" ? "New community" : "New individual counsellor"}</h2>
            <div className="mt-5 space-y-5">
              {kind === "community" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Row label="Community name"><Input required maxLength={120} value={community.name} onChange={(e) => setCommunity({ ...community, name: e.target.value })} /></Row>
                  <Row label="Country"><Input maxLength={80} value={community.country} onChange={(e) => setCommunity({ ...community, country: e.target.value })} /></Row>
                  <Row label="What it does" wide><Textarea rows={3} maxLength={1000} value={community.bio} onChange={(e) => setCommunity({ ...community, bio: e.target.value })} /></Row>
                </div>
              )}
              <div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Row label={kind === "community" ? "Full name of the first owner" : "Full name"}><Input required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} /></Row>
                  <Row label={kind === "community" ? "Their email" : "Email"}><Input required type="email" maxLength={255} value={email} onChange={(e) => setEmail(e.target.value)} /></Row>
                </div>
                <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
                  You get a temporary password to give them, and they choose their own when they first sign in. If this email already has a Finders account, they keep that login.{kind === "community" && " They can add more admins afterwards."}
                </p>
              </div>
              {kind === "individual" && <CounsellorFieldset value={fields} onChange={(next) => setFields((f) => ({ ...f, ...next }))} />}
            </div>
            <div className="mt-7 flex justify-end gap-2.5 border-t border-border pt-5">
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={busy}>{busy ? "Saving…" : kind === "community" ? "Create community" : "Add counsellor"}</Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Choose({ onPick, disabled }: { onPick: (kind: Kind) => void; disabled?: boolean }) {
  return (
    <div className="mt-5 grid gap-4 sm:grid-cols-2">
      {KINDS.map((k) => (
        <button key={k.id} type="button" disabled={disabled} onClick={() => onPick(k.id)} className="flex cursor-pointer flex-col items-start rounded-xl border border-input p-5 text-left transition-colors hover:border-primary hover:bg-primary-soft disabled:opacity-60">
          <k.icon className="size-7 text-primary" />
          <span className="mt-4 text-lg font-semibold">{k.title}</span>
          <span className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{k.body}</span>
        </button>
      ))}
    </div>
  );
}

function Group({ title, note, empty, children }: { title: string; note?: string; empty?: string; children: React.ReactNode[] }) {
  return <Panel title={title} note={note}>{children.length ? <ul className="grid gap-2">{children}</ul> : <Empty>{empty}</Empty>}</Panel>;
}

const Empty = ({ children }: { children: React.ReactNode }) => <p className="rounded-xl bg-canvas px-6 py-8 text-center text-sm text-muted-foreground">{children}</p>;

function Line({ person, detail, paused, children }: { person: Person; detail: string; paused?: boolean; children: React.ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl bg-canvas px-4 py-3">
      <CreatorAvatar name={person.name} src={person.avatar} className={cn("size-10", paused && "opacity-50")} />
      <div className="min-w-48 flex-1">
        <p className="font-medium">{person.name}{paused && <span className="ml-2 rounded bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">Paused</span>}</p>
        <p className="text-[13px] text-muted-foreground">{detail}</p>
      </div>
      <div className="flex items-center gap-2.5">{children}</div>
    </li>
  );
}
