"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { AnimatePresence, m as motion } from "framer-motion";
import { cn } from "@/lib/cn";

export type FaqItem = { q: string; a: string };

export function FaqAccordion({ title, items }: { title: string; items: FaqItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  if (!items.length) return null;

  return (
    <div className="mx-auto max-w-3xl faq-rail">
      <div className="text-center">
        <h2 className="font-display text-3xl font-bold tracking-tight md:text-4xl">{title}</h2>
      </div>
      <div className="mt-10 space-y-3">
        {items.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={item.q}
              className={cn(
                "group overflow-hidden rounded-2xl border transition-all duration-300",
                isOpen
                  ? "border-primary/50 bg-card shadow-lg ring-1 ring-primary/20"
                  : "border-border/40 bg-background/60 shadow-sm hover:border-primary/30 hover:bg-card/80",
              )}
            >
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="flex w-full cursor-pointer items-center justify-between gap-4 p-5 text-left text-sm font-semibold transition-colors hover:text-primary md:p-6 md:text-base"
                aria-expanded={isOpen}
              >
                <span className={cn("transition-colors", isOpen && "text-primary font-bold")}>{item.q}</span>
                <ChevronDown
                  className={cn(
                    "size-5 shrink-0 text-muted-foreground transition-transform duration-300 group-hover:text-primary",
                    isOpen && "rotate-180 text-primary",
                  )}
                />
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    key="content"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <div className="border-t border-border/30 px-5 pb-5 pt-3 md:px-6 md:pb-6 md:pt-4">
                      <p className="text-sm leading-relaxed text-muted-foreground">{item.a}</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
}
