"use client";

import { Button } from "@/components/ui/button";
import { Bot, RotateCw } from "lucide-react";

export function ScrapeButton({ busy, disabled, onClick }: { busy: boolean; disabled: boolean; onClick: () => void }) {
  return (
    <Button
      onClick={onClick}
      disabled={busy || disabled}
      className="h-11 rounded-xl bg-primary text-primary-foreground font-bold px-5 shadow-lg shadow-primary/20"
    >
      {busy ? <RotateCw className="size-4 animate-spin" /> : <Bot className="size-4" />}
      <span>{busy ? "Walking the sites..." : "Scrape all, one by one"}</span>
    </Button>
  );
}

