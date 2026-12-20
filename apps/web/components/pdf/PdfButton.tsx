"use client";

import { useState, type ComponentProps } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/** Builds a PDF and downloads it. The builder itself loads on the first click. */
export function PdfButton({ make, children = "Download PDF", ...props }: { make: () => Promise<void> } & Omit<ComponentProps<typeof Button>, "onClick">) {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      size="lg"
      {...props}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await make().catch((err) => {
          console.error(err);
          toast.error("Could not make the PDF. Check your connection and try again.");
        });
        setBusy(false);
      }}
    >
      <Download className="size-4" /> {busy ? "Making it\u2026" : children}
    </Button>
  );
}
