"use client";

import { useId, useState, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { AnimatePresence, m as motion } from "framer-motion";
import { cn } from "@/lib/cn";

export type FaqItem = { q: string; a: string };

export function FaqAccordion({ title, description, items }: { title: string; description?: ReactNode; items: FaqItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const baseId = useId();

  if (!items.length) return null;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16">
      <div>
        <h2 className="heading-section">{title}</h2>
        {description && <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      <div className="border-t border-border">
        {items.map((item, idx) => {
          const isOpen = openIndex === idx;
          const panelId = `${baseId}-${idx}`;
          return (
            <div key={item.q} className="border-b border-border">
              <h3>
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="flex w-full cursor-pointer items-center justify-between gap-6 py-5 text-left text-base font-semibold text-foreground transition-colors hover:text-primary"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                >
                  <span>{item.q}</span>
                  <Plus
                    className={cn("size-5 shrink-0 text-muted-foreground transition-transform duration-200", isOpen && "rotate-45")}
                  />
                </button>
              </h3>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    key="content"
                    id={panelId}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <p className="max-w-2xl pb-6 text-[15px] leading-relaxed text-muted-foreground">{item.a}</p>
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
