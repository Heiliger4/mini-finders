"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { Row } from "@/components/counsellors/CounsellorFields";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";

type Mine = { review: { rating: number; body: string; about: string | null; status: string } | null };

/** Write or change your review of a counsellor, or of Finders when no counsellor is given. */
export function ReviewButton({ counsellor, size, variant = "outline" }: { counsellor?: { id: string; name: string }; size?: "sm" | "lg"; variant?: "outline" | "primary" }) {
  const { me } = useAuth();
  const router = useRouter();
  const mine = useQuery({
    queryKey: ["my-review", counsellor?.id ?? ""],
    queryFn: () => api<Mine>(`/reviews/mine${counsellor ? `?counsellor=${counsellor.id}` : ""}`),
    enabled: Boolean(me),
  });
  const [open, setOpen] = useState(false);
  if (me?.user.id === counsellor?.id && counsellor) return null;
  const has = Boolean(mine.data?.review);

  function start() {
    if (!me) return void toast("Sign in to write a review", { action: { label: "Sign in", onClick: () => router.push("/auth") } });
    setOpen(true);
  }
  return (
    <>
      <span className="inline-flex flex-col items-start gap-2 md:items-end">
        <Button size={size} variant={variant} disabled={Boolean(me) && mine.isLoading} onClick={start}>
          {has ? "Change your review" : "Write a review"}
        </Button>
        {mine.data?.review?.status === "pending" && <span className="text-sm text-muted-foreground">Yours is waiting for our approval.</span>}
      </span>
      {open && mine.data && <ReviewForm counsellor={counsellor} before={mine.data.review} onClose={() => setOpen(false)} />}
    </>
  );
}

function ReviewForm({ counsellor, before, onClose }: { counsellor?: { id: string; name: string }; before: Mine["review"]; onClose: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({ rating: before?.rating ?? 0, body: before?.body ?? "", about: before?.about ?? "" });
  const [busy, setBusy] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form.rating) return void toast.error("Choose from 1 to 5 stars.");
    setBusy(true);
    try {
      await api("/reviews", { method: "PUT", body: JSON.stringify({ ...form, counsellor_id: counsellor?.id }) });
      await qc.invalidateQueries({ queryKey: ["my-review"] });
      toast.success("Thank you. We read each review before it appears.");
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send");
      setBusy(false);
    }
  }
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <form onSubmit={save}>
          <h2 className="text-lg font-semibold">{counsellor ? `How was ${counsellor.name}?` : "How has Finders helped you?"}</h2>
          <fieldset className="mt-5">
            <legend className="sr-only">Stars</legend>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n} className="cursor-pointer rounded-md p-1 has-focus-visible:outline-2 has-focus-visible:outline-ring">
                  <input type="radio" name="rating" className="sr-only" checked={form.rating === n} onChange={() => setForm({ ...form, rating: n })} aria-label={`${n} ${n === 1 ? "star" : "stars"}`} />
                  <Star className={cn("size-8 transition-colors", n <= form.rating ? "fill-[#f5a623] text-[#f5a623]" : "text-input")} />
                </label>
              ))}
            </div>
          </fieldset>
          <div className="mt-5 space-y-4">
            <Row label="Your words">
              <Textarea required minLength={20} maxLength={600} rows={5} placeholder="What changed for you? Be specific." value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
            </Row>
            <Row label="Who you are (optional)">
              <Input maxLength={120} placeholder="Master's student in Ghent" value={form.about} onChange={(e) => setForm({ ...form, about: e.target.value })} />
            </Row>
          </div>
          <p className="mt-4 text-[13px] leading-relaxed text-muted-foreground">Your name and photo are shown with it.</p>
          <div className="mt-6 flex justify-end gap-2.5">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Sending…" : "Send review"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
