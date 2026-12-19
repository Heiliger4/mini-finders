import Link from "next/link";
import { BrandMark, Wordmark } from "@/components/brand/Wordmark";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "/find", label: "Scholarships" },
      { href: "/guides", label: "Guides" },
      { href: "/creators", label: "Creators" },
      { href: "/pricing", label: "Pricing" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About" },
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
    <footer className="bg-band text-band-foreground">
      <div className="page-shell py-14 md:py-20">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,2fr)]">
          <div>
            <Link href="/" className="inline-flex items-center gap-2.5" aria-label="Finders home">
              <BrandMark className="size-8" />
              <Wordmark className="text-2xl" />
            </Link>
            <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-band-muted">
              A catalogue of scholarships, a tracker for your applications, and an advisor that answers from real listings.
            </p>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-10 sm:grid-cols-3">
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
      </div>
    </footer>
  );
}
