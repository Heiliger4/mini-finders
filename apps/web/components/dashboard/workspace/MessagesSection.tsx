"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, CheckCheck, MessageCircle, Send } from "lucide-react";
import { toast } from "sonner";
import { useSearchParams } from "@/lib/navigation";
import { api } from "@/lib/api";
import { LONG_TEXT, MessageField } from "@/components/chat/MessageField";
import { cn } from "@/lib/cn";
import { CreatorAvatar } from "@/components/creators/CreatorAvatar";
import { Nothing, NothingPage } from "@/components/dashboard/kit";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Skeleton } from "@/components/ui/skeleton";

type Person = { id: string; name: string; avatar: string | null };
type Chat = { id: string; with: Person; role: "student" | "counsellor"; last: { body: string; mine: boolean; read: boolean; created_at: string }; unread: number };
type Message = { id: string; body: string; mine: boolean; read: boolean; created_at: string };
type Thread = { id: string; with: Person; role: "student" | "counsellor"; more: boolean; messages: Message[] };

/** One grey tick: sent. Two blue ticks: the other person has read it. */
function Ticks({ read }: { read: boolean }) {
  const Icon = read ? CheckCheck : Check;
  return <Icon role="img" aria-label={read ? "Read" : "Sent"} className={cn("size-4 shrink-0", read ? "text-[#1d9bf0]" : "text-muted-foreground")} strokeWidth={2.25} />;
}

const when = (iso: string) => {
  const d = new Date(iso);
  return d.toDateString() === new Date().toDateString() ? d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};

export function MessagesSection() {
  const sp = useSearchParams();
  const [open, setOpen] = useState<string | null>(sp.get("c"));
  const chats = useQuery({ queryKey: ["messages"], queryFn: () => api<Chat[]>("/messages"), refetchInterval: 10_000 });

  if (chats.isLoading) return <Skeleton className="h-96 w-full rounded-xl" />;
  if (!chats.data?.length)
    return (
      <NothingPage icon={MessageCircle} title={chats.isError ? "We couldn't load your messages" : "No messages yet"} action={chats.isError ? <Button onClick={() => void chats.refetch()}>Try again</Button> : <ButtonLink href="/counsellors">Find a counsellor</ButtonLink>}>
        {chats.isError ? "Try again in a moment." : "Find a counsellor and ask your first question. It is free to ask."}
      </NothingPage>
    );

  return (
    <div className="dash-panel grid rounded-2xl border border-border bg-card h-[calc(100dvh-var(--nav-h)-12rem)] min-h-[460px] overflow-hidden md:grid-cols-[300px_minmax(0,1fr)]">
      <ul className={cn("overflow-y-auto border-border md:border-r", open && "max-md:hidden")} aria-label="Conversations">
        {chats.data.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => setOpen(c.id)} aria-current={open === c.id} className={cn("flex w-full cursor-pointer items-center gap-3 border-b border-border px-4 py-3.5 text-left transition-colors hover:bg-muted", open === c.id && "bg-primary-soft")}>
              <CreatorAvatar name={c.with.name} src={c.with.avatar} className="size-10" />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className={cn("truncate text-sm", c.unread ? "font-semibold" : "font-medium")}>{c.with.name}</span>
                  <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                    {c.last.mine && <Ticks read={c.last.read} />}
                    {when(c.last.created_at)}
                  </span>
                </span>
                <span className="mt-0.5 flex items-center justify-between gap-2">
                  <span className={cn("truncate text-[13px]", c.unread ? "text-foreground" : "text-muted-foreground")}>{c.last.mine && "You: "}{c.last.body}</span>
                  {c.unread > 0 && <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground" aria-label={`${c.unread} unread`}>{c.unread}</span>}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {open ? <ThreadView key={open} id={open} onBack={() => setOpen(null)} /> : <div className="hidden p-3 md:flex"><Nothing icon={MessageCircle} title="Choose a conversation">Or start a new one from a counsellor&apos;s page.</Nothing></div>}
    </div>
  );
}

function ThreadView({ id, onBack }: { id: string; onBack: () => void }) {
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const thread = useInfiniteQuery({
    queryKey: ["thread", id],
    queryFn: ({ pageParam }) => api<Thread>(`/messages/${id}${pageParam ? `?before=${encodeURIComponent(pageParam)}` : ""}`),
    initialPageParam: "",
    getNextPageParam: (last) => (last.more ? last.messages[0]?.created_at : undefined),
    refetchInterval: 4_000,
  });
  const first = thread.data?.pages[0];
  const messages = [...(thread.data?.pages ?? [])].reverse().flatMap((p) => p.messages);
  const latest = messages[messages.length - 1]?.id;

  // Reading clears the unread marks, so refresh the list and the bell.
  useEffect(() => {
    if (!latest) return;
    end.current?.scrollIntoView({ block: "nearest" });
    void qc.invalidateQueries({ queryKey: ["messages"] });
    void qc.invalidateQueries({ queryKey: ["notifications"] });
  }, [latest, qc]);

  async function send() {
    const body = text.trim();
    if (!body || busy) return;
    setBusy(true);
    try {
      // One message holds 4000 letters. A longer text goes as several, cut between words.
      let rest = body;
      while (rest) {
        const space = Math.max(rest.lastIndexOf("\n", LONG_TEXT), rest.lastIndexOf(" ", LONG_TEXT));
        const cut = rest.length <= LONG_TEXT ? rest.length : space > LONG_TEXT / 2 ? space : LONG_TEXT;
        await api(`/messages/${id}`, { method: "POST", body: JSON.stringify({ body: rest.slice(0, cut) }) });
        rest = rest.slice(cut).trim();
        setText(rest);
      }
      await thread.refetch();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="flex min-h-0 min-w-0 flex-col" aria-label={first ? `Conversation with ${first.with.name}` : "Conversation"}>
      <header className="flex items-center gap-3 border-b border-border px-4 py-3">
        <button type="button" onClick={onBack} aria-label="Back to conversations" className="-ml-2 grid size-10 cursor-pointer place-items-center rounded-lg hover:bg-muted md:hidden">
          <ArrowLeft className="size-5" />
        </button>
        {first && (
          <>
            <CreatorAvatar name={first.with.name} src={first.with.avatar} className="size-9" />
            <div className="min-w-0">
              <p className="truncate font-semibold">
                {first.role === "counsellor" ? <Link href={`/counsellors/${first.with.id}`} className="underline-offset-4 hover:underline">{first.with.name}</Link> : first.with.name}
              </p>
              <p className="text-[13px] text-muted-foreground">{first.role === "counsellor" ? "Counsellor" : "Student"}</p>
            </div>
          </>
        )}
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5" aria-live="polite">
        {thread.hasNextPage && (
          <div className="mb-5 text-center">
            <Button size="sm" variant="outline" disabled={thread.isFetchingNextPage} onClick={() => void thread.fetchNextPage()}>Show earlier messages</Button>
          </div>
        )}
        {thread.isError && !first && <p className="text-center text-sm text-muted-foreground">This conversation could not be opened.</p>}
        <ol className="space-y-2.5">
          {messages.map((m) => (
            <li key={m.id} className={cn("flex", m.mine && "justify-end")}>
              <div className={cn("max-w-[85%] rounded-2xl px-4 py-2.5 sm:max-w-[70%]", m.mine ? "rounded-br-md bg-primary-muted" : "rounded-bl-md border border-border bg-card")}>
                <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">{m.body}</p>
                <p className="mt-1 flex items-center justify-end gap-1 text-xs text-muted-foreground">
                  {when(m.created_at)}
                  {m.mine && <Ticks read={m.read} />}
                </p>
              </div>
            </li>
          ))}
        </ol>
        <div ref={end} />
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
        className="flex items-end gap-2.5 border-t border-border p-3"
      >
        <MessageField value={text} onValue={setText} onSend={() => void send()} aria-label="Write a message" placeholder="Write a message" className="flex-1 px-3.5 py-[9px]" />
        <Button type="submit" disabled={busy || !text.trim()} aria-label="Send"><Send className="size-4" /></Button>
      </form>
    </section>
  );
}
