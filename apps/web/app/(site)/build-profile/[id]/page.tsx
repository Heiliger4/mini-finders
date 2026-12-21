import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { PROFILE_FIELDS, PROFILE_STAGES, PROGRAMME_KINDS, type ProfileItem } from "@finders/shared";
import { formatOf, kindOf, OpportunityCard } from "@/components/profile/OpportunityCard";
import { LinkedText } from "@/components/ui/linked-text";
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

// How to do well, by type. Shown under every opportunity of that type.
const ADVICE: Record<string, { title: string; steps: string[] }> = {
  volunteer: { title: "Make it count", steps: ["Choose something you can keep doing. Three months in one place says more than one day in ten places.", "Agree on a clear task, and write down what you did each week.", "At the end, ask for a short letter with your role, dates and results.", "In your essay, tell one story: the problem, what you did, and what changed."] },
  internship: { title: "How to get it", steps: ["Read three recent interns' profiles on LinkedIn, and see what they had done before.", "Rewrite your CV for this place. Put the most relevant work first, on one page.", "In your letter, name the team or project you want, and say what you can do from the first week.", "Apply early. Many places read applications as they arrive.", "Ask before you accept: is it paid, who supervises you, and will you get a reference?"] },
  fellowship: { title: "How to stand out", steps: ["Write one sentence that says what problem you work on. Use it everywhere.", "Give results with numbers: people reached, money raised, rules changed.", "Explain why now, and what you will do in the year after.", "Choose referees who saw you lead, and give them your draft a month before."] },
  startup: { title: "Before you apply", steps: ["Describe your customer and their problem in two sentences, without technical words.", "Show proof: sales, users, a test, or letters from people who will buy.", "Say exactly what the money pays for, and what it lets you reach.", "Check if it is a grant, a loan or an investment. An investment takes a part of your company.", "Never pay to apply. Real programmes are free."] },
  training: { title: "How to get a place", steps: ["Tell your employer first. You often need their signature, and it takes the longest.", "Say what problem at work the course will help you solve.", "Prepare a plan of one page for what you will do when you return.", "Ask the embassy or the organisers how many places your country has."] },
  certificate: { title: "Get the most from it", steps: ["Set two fixed hours a week, and finish one course before you start another.", "Build something with what you learned, and put a link to it on your CV.", "List the certificate with the date and the skill, not only its name."] },
  competition: { title: "How to prepare", steps: ["Read last year's winners. They show what the judges like.", "Build a team with different skills, and share the tasks early.", "Finish a week before the deadline, and ask someone outside your subject to read it.", "Win or lose, keep the project: it is a story for your scholarship essay."] },
  degree: { title: "Check before you pay", steps: ["Confirm that your country accepts the degree, and ask your employer too.", "Add up the whole price, with exams and fees, not only one course.", "Try a free class first, to see if online study suits you.", "Plan your week. Most people who leave run out of time, not ability."] },
  executive: { title: "Check before you pay", steps: ["Ask your employer to share the cost, and offer to teach the team what you learn.", "Speak to one person who finished it.", "Choose the programme for a problem you have now at work."] },
};

/** The full text: "## " starts a section, "- " a bullet. Everything else is a paragraph. */
function Details({ text }: { text: string }) {
  const sections = text.split(/^## /m).filter((s) => s.trim());
  return (
    <div className="space-y-9">
      {sections.map((section, i) => {
        const [first, ...rest] = section.trim().split("\n");
        // Text before the first heading has none of its own.
        const headed = i > 0 || text.trimStart().startsWith("## ");
        const lines = (headed ? rest : [first, ...rest]).map((l) => l.trim()).filter(Boolean);
        const blocks: (string | string[])[] = [];
        for (const line of lines) {
          const last = blocks[blocks.length - 1];
          if (!line.startsWith("- ")) blocks.push(line);
          else if (Array.isArray(last)) last.push(line.slice(2));
          else blocks.push([line.slice(2)]);
        }
        return (
          <section key={first}>
            {headed && <h2 className="text-xl font-semibold tracking-[-0.01em]">{first}</h2>}
            <div className="mt-3 space-y-3 text-base leading-relaxed text-foreground/85">
              {blocks.map((b) =>
                Array.isArray(b) ? (
                  <ul key={b[0]} className="list-disc space-y-1.5 pl-5 marker:text-primary">
                    {b.map((li) => (
                      <li key={li}><LinkedText>{li}</LinkedText></li>
                    ))}
                  </ul>
                ) : (
                  <p key={b}><LinkedText>{b}</LinkedText></p>
                ),
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}

export default async function OpportunityPage({ params }: Props) {
  const { id } = await params;
  const item = await load(id);
  if (!item) notFound();
  const advice = ADVICE[item.kind];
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
        <div className="space-y-10">
          {item.details ? <Details text={item.details} /> : <Details text={`## What it is\n${item.summary}${item.helps ? `\n## Why it helps\n${item.helps}` : ""}${item.who ? `\n## Who can join\n${item.who}` : ""}${item.cost ? `\n## What it costs\n${item.cost}` : ""}`} />}
          {advice && (
            <section className="rounded-xl bg-canvas p-6 md:p-7">
              <h2 className="text-xl font-semibold tracking-[-0.01em]">{advice.title}</h2>
              <ol className="mt-4 space-y-3 text-[15px] leading-relaxed">
                {advice.steps.map((step, i) => (
                  <li key={step} className="flex gap-3.5">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">{i + 1}</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
        <div className="space-y-10 lg:sticky lg:top-28 lg:self-start">
        <section>
          <h2 className="text-lg font-semibold">At a glance</h2>
          <dl className="mt-4 border-b border-border text-[15px] leading-relaxed">
            {facts.map(([k, v]) => (
              <div key={k} className="grid gap-x-6 gap-y-0.5 border-t border-border py-3.5 sm:grid-cols-[7.5rem_1fr]">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
        {item.details && item.helps && (
          <section>
            <h2 className="text-lg font-semibold">For your application</h2>
            <p className="mt-4 border-t border-border pt-3.5 text-[15px] leading-relaxed text-muted-foreground"><LinkedText>{item.helps}</LinkedText></p>
          </section>
        )}
        </div>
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
