import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

const button = cva(
  "cursor-pointer inline-flex items-center justify-center gap-2 rounded-[10px] text-sm font-semibold transition-all duration-300 ease-out hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:scale-95 disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_hsl(var(--primary)/0.12)]",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground hover:bg-primary/90 hover:shadow-primary/25",
        muted: "bg-secondary text-foreground hover:bg-muted",
        outline: "border border-border bg-card text-foreground hover:bg-muted hover:border-border/80",
        ghost: "text-muted-foreground hover:bg-muted hover:text-foreground hover:shadow-none",
        destructive: "bg-destructive text-destructive-foreground hover:opacity-90 hover:shadow-destructive/25",
      },
      size: {
        sm: "h-9 px-3.5 text-sm",
        md: "h-10 px-4",
        lg: "h-11 px-5",
        icon: "size-10 px-0",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof button>;

export function Button({ className, variant, size, ...props }: Props) {
  return <button className={cn(button({ variant, size }), className)} {...props} />;
}
