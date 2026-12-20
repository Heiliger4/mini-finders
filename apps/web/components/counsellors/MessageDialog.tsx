"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

/** "Message" button: a short first message, then the conversation continues in the dashboard. */
export function MessageButton({ id, name, className, size }: { id: string; name: string; className?: string; size?: "sm" | "lg" }) {
  const { me } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  if (me?.user?.id === id) return null;

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    try {
      const { id: conversation } = await api<{ id: string }>(`/messages/to/${id}`, { method: "POST", body: JSON.stringify({ body }) });
      await qc.invalidateQueries({ queryKey: ["messages"] });
      router.push(`/dashboard?tab=messages&c=${conversation}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send");
      setBusy(false);
    }
  }

  return (
    <>
      <Button
        size={size}
        variant="outline"
        className={className}
        onClick={() => {
          if (me) return setOpen(true);
          toast(`Sign in to message ${name}`, { description: "An account is free.", action: { label: "Sign in", onClick: () => router.push("/auth") } });
        }}
      >
        <MessageCircle className="size-4" /> Message
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
        <form onSubmit={send}>
          <h2 className="text-lg font-semibold">Message {name}</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">Say what you study, what you are aiming for, and what you need help with.</p>
          <Textarea autoFocus required rows={6} maxLength={4000} value={body} onChange={(e) => setBody(e.target.value)} aria-label="Your message" className="mt-4" />
          <div className="mt-4 flex justify-end gap-2.5">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={busy || !body.trim()}>{busy ? "Sending…" : "Send message"}</Button>
          </div>
        </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
