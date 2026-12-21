"use client";

import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, FileText, Globe, GraduationCap, MapPin, MessageCircle, Plus, Search, Tag, X, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Panel } from "@/components/dashboard/kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TableSkeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";

type List = { id: string; title: string; note: string; icon: LucideIcon; example: string };
export const LISTS: List[] = [
  { id: "categories", title: "Scholarship categories", note: "How scholarships are sorted.", icon: Tag, example: "Women in science" },
  { id: "study_levels", title: "Study levels", note: "From high school to postdoc.", icon: GraduationCap, example: "Short course" },
  { id: "fields_of_study", title: "Fields of study", note: "Subjects people can choose.", icon: BookOpen, example: "Marine biology" },
  { id: "countries", title: "Countries", note: "Where scholarships and professors can be.", icon: Globe, example: "Rwanda" },
  { id: "regions", title: "Regions", note: "Bigger areas, such as Europe or East Africa.", icon: MapPin, example: "East Africa" },
  { id: "blog_categories", title: "Guide categories", note: "How guides are sorted.", icon: FileText, example: "Visa tips" },
  { id: "contact_topics", title: "Contact topics", note: "What people can choose in the contact form.", icon: MessageCircle, example: "Partnerships" },
];
export const useLists = () => useQuery({ queryKey: ["system-settings"], queryFn: () => api<Record<string, string[]>>("/system-settings") });

/** One list of words that the whole site chooses from. Each change is saved at once, and can be taken back. */
export function SettingList({ list }: { list: List }) {
  const settings = useLists();
  if (settings.isError) return <p className="text-sm">The list could not be loaded. Refresh the page to try again.</p>;
  if (!settings.data) return <TableSkeleton rows={8} />;
  return <Words {...list} items={settings.data[list.id] ?? []} />;
}

function Words({ title, note, icon, example, items, id }: List & { items: string[] }) {
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const shown = items.filter((x) => x.toLowerCase().includes(search.trim().toLowerCase()));

  async function save(next: string[], done: string, back?: string[]) {
    setBusy(true);
    try {
      await api(`/admin/system-settings/${id}`, { method: "PATCH", body: JSON.stringify({ items: next }) });
      await qc.invalidateQueries({ queryKey: ["system-settings"] });
      toast.success(done, back && { action: { label: "Undo", onClick: () => void save(back, "Put back") } });
      setText("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Not saved. Try again.");
    }
    setBusy(false);
  }
  function add(e: FormEvent) {
    e.preventDefault();
    const words = [...new Set(text.split(",").map((x) => x.trim()).filter(Boolean))];
    const fresh = words.filter((w) => !items.some((x) => x.toLowerCase() === w.toLowerCase()));
    if (!fresh.length) return void (words.length && toast.error(words.length === 1 ? `${words[0]} is already in the list.` : "They are all in the list already."));
    void save([...fresh, ...items], fresh.length === 1 ? `${fresh[0]} added` : `${fresh.length} added`);
  }
  return (
    <Panel icon={icon} title={<>{title} <span className="ml-1 text-sm font-normal tabular-nums text-muted-foreground">{items.length}</span></>} note={`${note} Changes are saved at once.`}>
      <form onSubmit={add} className="flex max-w-2xl gap-2.5">
        <Input aria-label={`Add to ${title.toLowerCase()}`} value={text} onChange={(e) => setText(e.target.value)} placeholder={`For example: ${example}`} className="h-10 flex-1" />
        <Button type="submit" disabled={busy || !text.trim()}><Plus className="size-4" /> Add</Button>
      </form>
      <p className="mt-1.5 text-[13px] text-muted-foreground">To add several at once, put commas between them.</p>
      {items.length > 24 && (
        <div className="relative mt-4 max-w-2xl">
          <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label={`Search ${title.toLowerCase()}`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search this list" className="h-10 pl-10" />
        </div>
      )}
      <ul className="mt-4 flex flex-wrap gap-2">
        {shown.map((x) => (
          <li key={x} className="flex items-center rounded-lg bg-canvas pl-3.5 text-sm font-medium">
            <span className="inline-block first-letter:uppercase">{x}</span>
            <button type="button" disabled={busy} aria-label={`Remove ${x}`} onClick={() => void save(items.filter((y) => y !== x), `${x} removed`, items)} className="grid size-10 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><X className="size-4" /></button>
          </li>
        ))}
      </ul>
      {!shown.length && <p className="rounded-xl bg-canvas py-8 text-center text-sm text-muted-foreground">{search ? "Nothing matches that search." : "This list is empty."}</p>}
    </Panel>
  );
}
