import { ogCard, OG_SIZE } from "@/lib/og-card";

export const alt = "Finders: find the scholarship that pays for your degree";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogCard({
    title: "Find the scholarship that pays for your degree",
    text: "Funded programmes worldwide, with the official apply link on every one.",
    facts: [
      { label: "Levels", value: "Undergraduate to PhD" },
      { label: "Application fee", value: "Never charged" },
    ],
  });
}
