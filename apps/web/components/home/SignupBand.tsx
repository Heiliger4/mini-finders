import { Check } from "lucide-react";
import { ButtonLink } from "@/components/ui/button-link";
import { cleanTitle } from "@/lib/scholarship";
import type { Scholarship } from "@/lib/types";

const STAGES = ["Preparing", "Applied", "Interview"];

/** The closing invitation, beside a picture of the tracker filled with listings from the catalogue. */
export function SignupBand({ signedIn, examples }: { signedIn: boolean; examples: Scholarship[] }) {
  return (
    <section className="overflow-hidden bg-[linear-gradient(120deg,#0f3fb4,#1b5ce6_55%,#3b8bff)] text-white dark:border-y dark:border-white/10 dark:bg-[radial-gradient(900px_circle_at_85%_15%,rgba(59,139,255,0.3),transparent_60%),linear-gradient(120deg,#091126,#0c1c47_60%,#0f2760)]">
      <div className="page-shell grid items-center gap-12 py-16 md:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-16">
        <div>
          <h2 className="text-balance font-serif text-[2.25rem] font-medium leading-[1.1] tracking-[-0.02em] sm:text-5xl">Your place abroad starts with one saved scholarship</h2>
          <ul className="mt-7 space-y-3 text-[17px] text-white/90">
            {["Keep a shortlist with every official apply link", "See each deadline before it gets close", "Ask the advisor what to prepare next"].map((line) => (
              <li key={line} className="flex gap-3">
                <Check className="mt-1 size-5 shrink-0" /> {line}
              </li>
            ))}
          </ul>
          <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-3">
            <ButtonLink href={signedIn ? "/dashboard?tab=tracker" : "/auth?mode=signup"} size="lg" className="bg-white! bg-none! text-[#1442be]! hover:bg-white/90!">
              {signedIn ? "Open your tracker" : "Create your free account"}
            </ButtonLink>
            {!signedIn && <span className="text-[15px] text-white/80">Free to start. No card needed.</span>}
          </div>
        </div>
        {examples.length >= 3 && (
          <div aria-hidden className="grid grid-cols-3 gap-3 rounded-2xl bg-white/12 p-3 ring-1 ring-white/25 max-sm:hidden lg:-mr-24 lg:rotate-[-3deg]">
            {STAGES.map((stage, i) => (
              <div key={stage} className="rounded-xl bg-white/12 p-2.5">
                <p className="px-1 pb-2.5 text-[13px] font-semibold">{stage}</p>
                {examples.filter((_, n) => n % 3 === i).slice(0, 2).map((s) => (
                  <div key={s.id} className="mb-2.5 rounded-lg bg-white p-3 text-[#101b33] shadow-lg dark:bg-[#17213a] dark:text-white dark:ring-1 dark:ring-white/10">
                    <p className="line-clamp-2 text-[13px] font-semibold leading-snug">{cleanTitle(s.title)}</p>
                    <p className="mt-1.5 truncate text-xs text-[#55637f] dark:text-white/60">{s.provider}</p>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
