import { linkParts } from "@/lib/autolink";

/** Plain text whose web and email addresses are links. */
export function LinkedText({ children }: { children: string }) {
  return linkParts(children).map(({ text, href }, i) =>
    href ? (
      <a
        key={i}
        href={href}
        {...(href.startsWith("mailto:") ? {} : { target: "_blank", rel: "noopener noreferrer" })}
        className="text-primary underline underline-offset-[3px] [overflow-wrap:anywhere]"
      >
        {text}
      </a>
    ) : (
      text
    ),
  );
}
