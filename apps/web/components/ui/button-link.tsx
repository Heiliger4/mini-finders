import Link from "next/link";
import type { VariantProps } from "class-variance-authority";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/cn";

type Props = React.ComponentProps<typeof Link> & VariantProps<typeof buttonStyles>;

/** A link that looks like a Button. One element, so it is one tab stop and valid HTML. */
export function ButtonLink({ className, variant, size, ...props }: Props) {
  return <Link className={cn(buttonStyles({ variant, size }), className)} {...props} />;
}
