import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { PROFILE_FIELDS, PROFILE_STAGES, PROGRAMME_KINDS, type ProfileItem } from "@finders/shared";
import { formatOf, kindOf, OpportunityCard } from "@/components/profile/OpportunityCard";
import { buttonStyles } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api";
import { formatDeadline } from "@/lib/scholarship";
import { DEFAULT_OG, metaDescription } from "@/lib/seo";

// Built on the first visit, then refreshed in the background at most every 5 minutes.
export const revalidate = 300;
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ id: string }> };
type Result = ProfileItem & { open: boolean; related: ProfileItem[] };

const load = cache(async (id: string) => {
  try {
    return await api<Result>(`/profile-opportunities/${encodeURIComponent(id)}`, { next: { revalidate: 300 } });
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const item = await load(id);
  if (!item) return { title: "Opportunity not found" };
  const title = `${item.title}, ${item.provider}`;
  const description = metaDescription(item.summary);
  return { title, description, alternates: { canonical: `/build-profile/${id}` }, openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: `/build-profile/${id}` } };
}

const names = (list: readonly { id: string; label: string }[], ids: string[], none: string) =>
  ids.length
    ? list
        .filter((o) => ids.includes(o.id))
        .map((o) => o.label)
        .join(", ")
    : none;

export default async function OpportunityPage({ params }: Props) {
  const { id } = await params;
  const item = await load(id);
  if (!item) notFound();
  const facts = [
    ["Where", item.location || formatOf(item)],
    ["Cost", item.cost || (item.free ? "Free" : null)],
    ["Time", item.duration],
    ["Who can join", item.who],
    ["Suits", names(PROFILE_STAGES, item.stages, "Every student")],
    ["Departments", names(PROFILE_FIELDS, item.fields, "Any department")],
    ["Closes", formatDeadline(item.deadline)],
  ].filter(([, v]) => v);

  return (
    <article>
      <header className="border-b border-border bg-canvas">
        <div className="page-shell py-8 md:py-12">
          <Link href={PROGRAMME_KINDS.includes(item.kind) ? "/programmes" : "/build-profile"} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            <ArrowLeft className="size-4" /> {PROGRAMME_KINDS.includes(item.kind) ? "All programmes" : "All opportunities"}
          </Link>
          <p className="mt-6 text-sm text-muted-foreground">
            <span className="font-medium text-primary">{kindOf(item)}</span> · {item.provider}
          </p>
          <h1 className="heading-page mt-2 max-w-3xl">{item.title}</h1>
          <p className="lede mt-4 max-w-2xl">{item.summary}</p>
          {item.open ? (
            <a href={item.url} target="_blank" rel="noreferrer" className={`${buttonStyles({ size: "lg" })} mt-7`}>
              Open official page <ArrowUpRight className="size-4" />
            </a>
          ) : (
            <p className="mt-7 w-fit rounded-lg bg-amber/10 px-4 py-3 text-sm text-amber">
              This round has closed. See the{" "}
              <a href={item.url} target="_blank" rel="noreferrer" className="font-medium underline underline-offset-4">
                official page
              </a>{" "}
              for the next one.
            </p>
          )}
        </div>
      </header>

      <div className="page-shell grid gap-10 py-10 md:py-14 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-16">
        <section>
          <h2 className="text-lg font-semibold">Details</h2>
          <dl className="mt-4 border-b border-border text-[15px] leading-relaxed">
            {facts.map(([k, v]) => (
              <div key={k} className="grid gap-x-6 gap-y-0.5 border-t border-border py-3.5 sm:grid-cols-[9rem_1fr]">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
        {item.helps && (
          <section>
            <h2 className="text-lg font-semibold">For your application</h2>
            <p className="mt-4 border-t border-border pt-3.5 text-[15px] leading-relaxed text-muted-foreground">{item.helps}</p>
          </section>
        )}
      </div>

      {item.related.length > 0 && (
        <section className="border-t border-border bg-canvas">
          <div className="page-shell py-14">
            <h2 className="heading-section">More like this</h2>
            <ul className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {item.related.map((r) => (
                <li key={r.id}>
                  <OpportunityCard item={r} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </article>
  );
}
