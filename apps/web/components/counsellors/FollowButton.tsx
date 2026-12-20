"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Plus } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";

/** Follow or unfollow a community or counsellor. Their new posts then appear in the bell. */
export function FollowButton({ id, name, quiet = false }: { id: string; name: string; /** Beside a more important button. */ quiet?: boolean }) {
  const { me } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const mine = useQuery({ queryKey: ["following"], queryFn: () => api<string[]>("/me/following"), enabled: Boolean(me) });
  const on = Boolean(me && mine.data?.includes(id));

  async function toggle() {
    if (!me) return void toast(`Sign in to follow ${name}`, { description: "An account is free.", action: { label: "Sign in", onClick: () => router.push("/auth") } });
    setBusy(true);
    try {
      const { following } = await api<{ following: boolean }>(`/managers/${id}/follow`, { method: "POST" });
      qc.setQueryData<string[]>(["following"], (list = []) => (following ? [...list, id] : list.filter((v) => v !== id)));
      // The public list is cached for a minute on the way here, so its count is moved by hand.
      qc.setQueryData<{ id: string; followerCount: number }[]>(["creators"], (list) => list?.map((c) => (c.id === id ? { ...c, followerCount: c.followerCount + (following ? 1 : -1) } : c)));
      void qc.invalidateQueries({ queryKey: ["manager", id] });
      void qc.invalidateQueries({ queryKey: ["mfollowers", id] });
      toast.success(following ? `You follow ${name}` : `You no longer follow ${name}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button variant={on || quiet ? "outline" : "primary"} aria-pressed={on} aria-label={`${on ? "Following" : "Follow"} ${name}`} disabled={busy || (Boolean(me) && mine.isLoading)} onClick={() => void toggle()}>
      {on ? <Check className="size-4" /> : <Plus className="size-4" />} {on ? "Following" : "Follow"}
    </Button>
  );
}
