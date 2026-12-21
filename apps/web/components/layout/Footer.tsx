import Link from "next/link";
import { YOUTUBE } from "@/lib/youtube";
import { BrandMark, Wordmark } from "@/components/brand/Wordmark";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "/find", label: "Scholarships" },
      { href: "/funds", label: "Funds" },
      { href: "/funds/countries", label: "Country directories" },
      { href: "/guides", label: "Guides" },
    ],
  },
  {
    title: "Guidance",
    links: [
      { href: "/student-guidance", label: "For students" },
      { href: "/professional-guidance", label: "For professionals" },
      { href: "/careers", label: "Career library" },
      { href: "/universities", label: "University shortlist" },
      { href: "/programmes", label: "Online degrees" },
      { href: "/build-profile", label: "Build your profile" },
      { href: "/counsellors", label: "Counsellors" },
      { href: "/become-a-counsellor", label: "Become a counsellor" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/for-schools", label: "For schools" },
      { href: "/for-companies", label: "For companies" },
      { href: "/about", label: "About" },
      { href: "/reviews", label: "Student reviews" },
      { href: "/contact", label: "Contact" },
      { href: "/dashboard", label: "Dashboard" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy", label: "Privacy policy" },
      { href: "/terms", label: "Terms of service" },
    ],
  },
];

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="overflow-hidden bg-band text-band-foreground">
      <div className="page-shell pt-14 md:pt-20">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,2fr)]">
          <div>
            <Link href="/" className="inline-flex items-center gap-2.5" aria-label="Finders home">
              <BrandMark className="size-8" />
              <Wordmark className="text-2xl" />
            </Link>
            <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-band-muted">
              A catalogue of scholarships, a tracker for your applications, and an advisor that answers from real listings.
            </p>
            <a
              href={YOUTUBE.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-2.5 rounded-lg border border-band-border px-3.5 py-2.5 text-sm font-medium transition-colors hover:bg-card"
            >
              <svg viewBox="0 0 48 34" className="h-4" aria-hidden>
                <rect width="48" height="34" rx="9" fill="#FF0033" />
                <path d="M19.5 10v14L32 17z" fill="#fff" />
              </svg>
              {YOUTUBE.name} on YouTube
            </a>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-10 sm:grid-cols-4">
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <h2 className="text-sm font-semibold">{col.title}</h2>
                <ul className="mt-4 space-y-3">
                  {col.links.map((l) => (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        className="text-sm text-band-muted underline-offset-4 transition-colors hover:text-band-foreground hover:underline"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="mt-14 border-t border-band-border pt-8 text-[13px] leading-relaxed text-band-muted">
          <p className="max-w-3xl">
            Finders is independent. We are not affiliated with the universities, foundations, or governments listed, and we never
            charge an application fee. Always confirm eligibility and dates on the official site before you apply.
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span>© {year} Finders. All rights reserved.</span>
            <span>
              Crafted by{" "}
              <a
                href="https://kiduspaulos.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-band-foreground underline decoration-band-border underline-offset-4 hover:decoration-current"
              >
                Kidus Paulos
              </a>
            </span>
          </div>
        </div>
        <div className="footer-name pb-[1.5%] pt-12 md:pt-16" aria-hidden>
          <span>
            {[..."FINDERS"].map((letter, i) => (
              <i key={i}>{letter}</i>
            ))}
          </span>
        </div>
      </div>
    </footer>
  );
}
