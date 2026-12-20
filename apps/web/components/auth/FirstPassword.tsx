"use client";

import { useState } from "react";
import { BrandMark, Wordmark } from "@/components/brand/Wordmark";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { api } from "@/lib/api";

/** Shown in place of every page until someone with a temporary password chooses their own. */
export function FirstPassword() {
  const { me, refresh, signOut } = useAuth();
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== again) return setError("The two passwords are not the same.");
    setBusy(true);
    setError("");
    try {
      await api("/me/first-password", { method: "POST", body: JSON.stringify({ password }) });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your password. Try again.");
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-canvas px-4 py-10">
      <div className="w-full max-w-[440px] rounded-xl border border-border bg-card p-8 shadow-lg">
        <p className="mb-8 inline-flex items-center gap-2.5">
          <BrandMark className="size-8" />
          <Wordmark className="text-xl" />
        </p>
        <h1 className="font-serif text-[2rem] font-medium leading-tight tracking-tight">Choose your password</h1>
        <p className="mb-7 mt-2 text-[15px] leading-relaxed text-muted-foreground">You signed in with a temporary password. Choose your own to continue.</p>
        <form className="space-y-4" onSubmit={(e) => void submit(e)}>
          {/* Lets a password manager save the new password under the right email. */}
          <input type="email" autoComplete="username" value={me?.user.email ?? ""} readOnly hidden />
          <div>
            <Label htmlFor="new-password">New password</Label>
            <Input id="new-password" className="mt-1.5" type={show ? "text" : "password"} autoComplete="new-password" required minLength={8} maxLength={128} placeholder="At least 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="new-password-again">Type it again</Label>
            <Input id="new-password-again" className="mt-1.5" type={show ? "text" : "password"} autoComplete="new-password" required minLength={8} maxLength={128} value={again} onChange={(e) => setAgain(e.target.value)} />
          </div>
          <label className="flex cursor-pointer items-center gap-2.5 text-sm">
            <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="size-4 accent-[hsl(var(--primary))]" /> Show password
          </label>
          {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
          <Button type="submit" className="h-12 w-full" disabled={busy}>{busy ? "Saving…" : "Save and continue"}</Button>
        </form>
        <button type="button" onClick={() => void signOut()} className="mt-5 w-full cursor-pointer text-center text-sm font-medium text-primary underline-offset-4 hover:underline">Sign out</button>
      </div>
    </main>
  );
}
