"use client";

import { Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";

export type Login = { email: string; password: string; name?: string };

/** The sign-in details of an account an admin just created. The password is shown only here. */
export function LoginDetails({ login, onClose }: { login: Login | null; onClose: () => void }) {
  async function copy() {
    if (!login) return;
    const message = `Hello${login.name ? ` ${login.name}` : ""},\n\nYour Finders account is ready.\n\nSign in: ${window.location.origin}/auth\nEmail: ${login.email}\nTemporary password: ${login.password}\n\nYou will choose your own password when you first sign in.`;
    try {
      await navigator.clipboard.writeText(message);
      toast.success("Copied. Paste it into a message to them.");
    } catch {
      toast.error("Could not copy. Select the details and copy them by hand.");
    }
  }
  return (
    <Dialog open={Boolean(login)} onOpenChange={onClose}>
      <DialogContent>
        <h2 className="text-lg font-semibold">Give {login?.name || "them"} these sign-in details</h2>
        <dl className="mt-5 divide-y divide-border rounded-lg border border-border">
          {[
            ["Email", login?.email],
            ["Temporary password", login?.password],
          ].map(([k, v]) => (
            <div key={k} className="px-4 py-3">
              <dt className="text-[13px] text-muted-foreground">{k}</dt>
              <dd className="mt-0.5 select-all break-all font-mono text-[15px] font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">The password is shown only once. They must choose their own when they first sign in.</p>
        <div className="mt-6 flex justify-end gap-2.5">
          <Button variant="outline" onClick={onClose}>Done</Button>
          <Button onClick={() => void copy()}><Copy className="size-4" /> Copy message</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
