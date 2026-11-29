"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSearchParams } from "@/lib/navigation";
import { toast } from "sonner";
import { BrandMark, Wordmark } from "@/components/brand/Wordmark";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/cn";
import { authClient } from "@/lib/auth-client";
import { ParticleLoader } from "@/components/ui/particle-loader";

function ResetForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) {
      toast.error("This reset link is missing a valid token. Request a new one.");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Passwords do not match. Please check and try again.");
      return;
    }
    if (password.length < 8) {
      toast.error("Password must be at least 8 characters long.");
      return;
    }
    setBusy(true);
    try {
      const res = await authClient.resetPassword({ newPassword: password, token });
      if (res.error) throw new Error(res.error.message);
      toast.success("Password updated! Sign in with your new password.");
      router.replace("/auth");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not reset password");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={(e) => void submit(e)}>
      <div>
        <Label>New password</Label>
        <div className="relative mt-1">
          <Input
            type={showPw ? "text" : "password"}
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
            className="pr-10"
          />
          <button
            type="button"
            onClick={() => setShowPw((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </div>

      <div>
        <Label>Confirm new password</Label>
        <div className="relative mt-1">
          <Input
            type={showPw ? "text" : "password"}
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter new password"
            className={cn(
              "pr-10",
              confirmPassword && password !== confirmPassword ? "border-destructive focus-visible:ring-destructive" : ""
            )}
          />
        </div>
        {confirmPassword && password !== confirmPassword && (
          <p className="mt-1 text-xs font-semibold text-destructive">Passwords do not match</p>
        )}
      </div>

      <Button className="h-12 w-full rounded-2xl font-bold" disabled={busy}>
        {busy ? "Saving new password…" : "Update password"}
      </Button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="page-shell grid min-h-screen place-items-center py-10">
      <div className="w-full max-w-[440px] rounded-[1.75rem] border border-border bg-card p-8 shadow-xl">
        <Link href="/" className="mb-6 flex items-center justify-center gap-2">
          <BrandMark className="size-10 rounded-2xl shadow-md shadow-primary/20" />
          <Wordmark className="text-2xl" />
        </Link>
        <h1 className="text-center font-display text-2xl font-extrabold">Choose a new password</h1>
        <p className="mt-1 mb-6 text-center text-sm text-muted-foreground">This page is opened from the email we send you.</p>
        <Suspense fallback={<ParticleLoader label="Opening reset" className="h-auto min-h-[20vh] py-8" />}>
          <ResetForm />
        </Suspense>
        <p className="mt-4 text-center text-sm">
          <Link href="/auth" className="text-primary">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
