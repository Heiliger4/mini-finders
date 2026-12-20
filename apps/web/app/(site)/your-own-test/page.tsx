import type { Metadata } from "next";
import { OrgPage } from "@/components/groups/OrgPage";
import { Band } from "@/components/guidance/kit";
import { DEFAULT_OG } from "@/lib/seo";

const title = "The Career Test Under Your Own Name";
const description = "For counsellors, tutors, youth groups and charities: give the Finders career test with your own name, logo and colour, and see every report.";
export const metadata: Metadata = { title, description, alternates: { canonical: "/your-own-test" }, openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/your-own-test" } };

export default function OwnTestPage() {
  return (
    <OrgPage
      kind="brand"
      title="Your name on the test"
      lead="For counsellors, tutorial centres, youth groups and charities. The same test and report, with your logo and colour at the top."
      visual={<BrandVisual />}
      how={[["Ask for access", "Tell us who you are. We check each request by hand."], ["Add your look", "Upload your logo and choose a colour."], ["Make groups", "One code for each group, client or event."], ["Read the reports", "Every report in one place, ready to print and talk about."]]}
      form={{ title: "Put your name on it", lead: "Free while we learn what people need." }}
      next={[{ label: "Take the test yourself", note: "Know it well before you give it.", href: "/guidance/test" }, { label: "Learn to read a report", note: "Part three of our free course.", href: "/counsellor-training" }, { label: "Be listed as a counsellor", note: "Students find you, book and write to you.", href: "/become-a-counsellor" }]}
    >
      <Band tone="tint" title="Three rules">
        <ul className="grid gap-x-12 gap-y-8 md:grid-cols-3">
          {[["Say who made it", "A small line says the test is by Finders. Please leave it there."], ["Do not sell it as a diagnosis", "You may charge for your time. The test shows interests, not ability or health."], ["Keep the answers private", "People agree to show their report to you, and to nobody else."]].map(([t, b]) => <li key={t} className="border-t-2 border-primary pt-5"><h3 className="text-xl font-semibold">{t}</h3><p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">{b}</p></li>)}
        </ul>
      </Band>
    </OrgPage>
  );
}

/** The same card, three owners. */
function BrandVisual() {
  return (
    <div aria-hidden className="relative mx-auto h-96 max-w-lg">
      {([["Hawassa Tutors", "#b4232f", "left-0 top-16 -rotate-6"], ["Youth Centre", "#0f766e", "right-0 top-12 rotate-6"], ["Your name", "#1949c8", "left-1/2 top-4 -translate-x-1/2"]] as const).map(([n, c, at]) => (
        <div key={n} className={`absolute w-60 overflow-hidden rounded-2xl border border-border bg-background shadow-xl ${at}`}>
          <div className="px-5 py-5 text-white" style={{ background: c }}><span className="block size-9 rounded-lg bg-white/25" /><p className="mt-3 text-lg font-semibold">{n}</p></div>
          <div className="p-5"><p className="font-serif text-2xl font-medium leading-tight">Find the work that fits you</p><div className="mt-5 space-y-2.5">{[80, 60, 45].map((w) => <span key={w} className="block h-2.5 rounded-full" style={{ width: `${w}%`, background: c, opacity: 0.35 }} />)}</div><span className="mt-6 block rounded-lg py-2.5 text-center text-sm font-semibold text-white" style={{ background: c }}>Start</span></div>
        </div>
      ))}
    </div>
  );
}
