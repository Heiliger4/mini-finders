"use client";

import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, FileText, Globe, GraduationCap, HandCoins, MapPin, MessageCircle, Plus, Search, Tag, X, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Panel } from "@/components/dashboard/kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TableSkeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";

type List = { id: string; title: string; note: string; icon: LucideIcon; example: string };
export const LISTS = {
  categories: [
    { id: "categories", title: "Scholarship categories", note: "How scholarships are sorted.", icon: Tag, example: "Women in science" },
    { id: "post_categories", title: "Funding types", note: "What a scholarship pays for.", icon: HandCoins, example: "Full Funding" },
    { id: "blog_categories", title: "Guide categories", note: "How guides are sorted.", icon: FileText, example: "Visa tips" },
    { id: "contact_topics", title: "Contact topics", note: "What people can choose in the contact form.", icon: MessageCircle, example: "Partnerships" },
  ],
  countries: [
    { id: "countries", title: "Countries", note: "Where scholarships and professors can be.", icon: Globe, example: "Rwanda" },
    { id: "regions", title: "Regions", note: "Bigger areas, such as Europe or East Africa.", icon: MapPin, example: "East Africa" },
  ],
  fields_of_study: [
    { id: "study_levels", title: "Study levels", note: "From high school to postdoc.", icon: GraduationCap, example: "Short course" },
    { id: "fields_of_study", title: "Fields of study", note: "Subjects people can choose.", icon: BookOpen, example: "Marine biology" },
  ],
} satisfies Record<string, List[]>;

/** Lists of words that the whole site chooses from. Each change is saved at once. */
export function SettingLists({ lists }: { lists: List[] }) {
  const settings = useQuery({ queryKey: ["system-settings"], queryFn: () => api<Record<string, string[]>>("/system-settings") });
  if (settings.isError) return <p className="text-sm">The lists could not be loaded. Refresh the page to try again.</p>;
  if (!settings.data) return <TableSkeleton rows={8} />;
  return <div className="grid grid-cols-1 items-start gap-4 2xl:grid-cols-2">{lists.map((list) => <Words key={list.id} {...list} items={settings.data[list.id] ?? []} />)}</div>;
}

function Words({ title, note, icon, example, items, id }: List & { items: string[] }) {
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const shown = items.filter((x) => x.toLowerCase().includes(search.trim().toLowerCase()));

  async function save(next: string[], done: string) {
    setBusy(true);
    try {
      await api(`/admin/system-settings/${id}`, { method: "PATCH", body: JSON.stringify({ items: next }) });
      await qc.invalidateQueries({ queryKey: ["system-settings"] });
      toast.success(done);
      setText("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Not saved. Try again.");
    }
    setBusy(false);
  }
  function add(e: FormEvent) {
    e.preventDefault();
    const word = text.trim();
    if (!word) return;
    if (items.some((x) => x.toLowerCase() === word.toLowerCase())) return void toast.error(`${word} is already in the list.`);
    void save([word, ...items], `${word} added`);
  }
  return (
    <Panel icon={icon} title={<>{title} <span className="ml-1 text-sm font-normal tabular-nums text-muted-foreground">{items.length}</span></>} note={note}>
      <form onSubmit={add} className="flex gap-2.5">
        <Input aria-label={`Add to ${title.toLowerCase()}`} value={text} onChange={(e) => setText(e.target.value)} placeholder={`For example: ${example}`} className="h-10 flex-1" />
        <Button type="submit" disabled={busy || !text.trim()}><Plus className="size-4" /> Add</Button>
      </form>
      {items.length > 24 && (
        <div className="relative mt-3">
          <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label={`Search ${title.toLowerCase()}`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search this list" className="h-10 pl-10" />
        </div>
      )}
      <ul className="mt-4 flex max-h-80 flex-wrap content-start gap-2 overflow-y-auto">
        {shown.map((x) => (
          <li key={x} className="flex items-center rounded-lg bg-canvas pl-3.5 text-sm font-medium">
            <span className="first-letter:uppercase">{x}</span>
            <button type="button" disabled={busy} aria-label={`Remove ${x}`} onClick={() => void save(items.filter((y) => y !== x), `${x} removed`)} className="grid size-10 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><X className="size-4" /></button>
          </li>
        ))}
      </ul>
      {!shown.length && <p className="rounded-xl bg-canvas py-8 text-center text-sm text-muted-foreground">{search ? "Nothing matches that search." : "This list is empty."}</p>}
    </Panel>
  );
}
