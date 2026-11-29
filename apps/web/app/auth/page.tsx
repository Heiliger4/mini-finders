"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSearchParams } from "@/lib/navigation";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { BrandMark, Wordmark } from "@/components/brand/Wordmark";
import { GoogleIcon } from "@/components/brand/GoogleIcon";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { api } from "@/lib/api";
import { useAuth } from "@/components/providers/auth-provider";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { cn } from "@/lib/cn";

const ERROR_COPY: Record<string, string> = {
  internal_server_error: "Google sign-in hit a server error. Please try again.",
  account_not_linked: "This email already has an account. Sign in with email first, then link Google.",
  unable_to_link_account: "Could not link Google to this account.",
  signup_disabled: "New Google sign-ups are currently paused.",
  state_mismatch: "That sign-in session expired. Try Google again.",
  no_code: "Google did not return a code. Try again.",
  invalid_code: "Google sign-in timed out reaching Google. Please try again.",
  oauth_provider_not_found: "Google sign-in is not configured on the server.",
};

function AuthPageInner() {
  const { me, loading, refresh } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<"login" | "signup" | "forgot">(
    searchParams.get("mode") === "signup" ? "signup" : "login",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (me) {
      toast.info("You're already logged in.");
      router.replace("/dashboard");
      return;
    }
    if (searchParams.get("mode") === "signup") setMode("signup");
    const code = searchParams.get("error");
    if (!code) return;

    console.error("[Auth] OAuth callback returned error code:", code);
    toast.error(ERROR_COPY[code] ?? `Sign-in did not complete (${code}). Please try again.`);
    setGoogleBusy(false);
    const url = new URL(window.location.href);
    url.searchParams.delete("error");
    window.history.replaceState({}, "", `${url.pathname}${url.search}`);
  }, [me, loading, router, searchParams]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (me) {
      toast.info("You're already logged in.");
      router.replace("/dashboard");
      return;
    }
    setBusy(true);
    try {
      if (mode === "forgot") {
        const res = await api<{ status?: boolean; message?: string }>("/auth/request-password-reset", {
          method: "POST",
          body: JSON.stringify({
            email,
            redirectTo: `${window.location.origin}/auth/reset`,
          }),
        });
        if (res.status === false) {
          throw new Error(res.message || "Failed to process password reset.");
        }
        toast.success("If that email exists, a reset link is on the way.");
        setMode("login");
      } else if (mode === "signup") {
        const res = await authClient.signUp.email({ email, password, name });
        if (res.error) {
          throw new Error(res.error?.message || res.error?.statusText || "Failed to create account. Email may already be registered.");
        }
        toast.success("Account created successfully!");
        await refresh();
        window.location.href = "/dashboard";
      } else {
        const res = await authClient.signIn.email({ email, password });
        if (res.error) {
          throw new Error(res.error?.message || res.error?.statusText || "Invalid email or password.");
        }
        toast.success("Welcome back!");
        await refresh();
        window.location.href = "/dashboard";
      }
    } catch (err) {
      const msg = err instanceof Error && err.message?.trim() ? err.message : "Authentication failed. Please try again.";
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    if (me) {
      toast.info("You're already logged in.");
      router.replace("/dashboard");
      return;
    }
    if (googleBusy) return;
    setGoogleBusy(true);
    try {
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const res = await authClient.signIn.social({
        provider: "google",
        callbackURL: `${origin}/dashboard`,
        errorCallbackURL: `${origin}/auth`,
      });
      if (res.error) {
        throw new Error(res.error?.message || res.error?.statusText || "Google sign-in failed.");
      }
    } catch (err) {
      const msg = err instanceof Error && err.message?.trim() ? err.message : "Google sign-in failed. Please try again.";
      toast.error(msg);
      setGoogleBusy(false);
    }
  }

  return (
    <div className="relative min-h-screen bg-background">

      <header className="page-shell relative z-40 flex items-center justify-between py-4">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" />
          Home
        </Link>
        <ThemeSwitcher />
      </header>

      <main className="page-shell relative z-10 grid min-h-[calc(100vh-4.5rem)] place-items-center pb-10">
        <div className="w-full max-w-[440px]">
          <div className="rounded-[12px] border border-border bg-card p-6 sm:p-8">
              <Link href="/" className="mb-6 flex items-center justify-center gap-2.5">
                <BrandMark className="size-9 rounded-xl shadow-md shadow-primary/20 transition-transform hover:scale-105" />
                <Wordmark className="text-lg" />
              </Link>

              <div className="mb-6 grid grid-cols-2 rounded-md bg-muted p-1">
                {(["login", "signup"] as const).map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setMode(id)}
                    className={cn(
                      "rounded-md py-1.5 text-sm font-medium transition-colors duration-150",
                      mode === id ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {id === "login" ? "Sign in" : "Sign up"}
                  </button>
                ))}
              </div>

              <h1 className="text-center font-display text-2xl font-extrabold tracking-tight">
                {mode === "login" ? "Welcome back" : mode === "signup" ? "Join Finders" : "Reset password"}
              </h1>
              <p className="mt-1 text-center text-sm text-muted-foreground">
                {mode === "login"
                  ? "Track applications, save listings, and pick up where you left off."
                  : mode === "signup"
                    ? "Save scholarships, manage professors, and get personalised advice."
                    : "Enter your email and we'll send a link to choose a new password."}
              </p>

              {mode !== "forgot" && (
                <>
                  <button
                    type="button"
                    onClick={() => void google()}
                    disabled={googleBusy}
                    className="mt-6 flex h-12 w-full items-center justify-center gap-3 rounded-2xl border border-border bg-background text-sm font-semibold shadow-sm transition hover:border-primary/40 hover:bg-muted disabled:opacity-60"
                  >
                    <span className="grid size-8 place-items-center rounded-full border border-border bg-card">
                      <GoogleIcon className="size-4" />
                    </span>
                    {googleBusy ? "Redirecting to Google…" : "Continue with Google"}
                  </button>

                  <div className="my-5 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                    <span className="h-px flex-1 bg-border" />
                    or email
                    <span className="h-px flex-1 bg-border" />
                  </div>
                </>
              )}

              <form className={`space-y-3 ${mode === "forgot" ? "mt-6" : ""}`} onSubmit={(e) => void onSubmit(e)}>
                {mode === "signup" && (
                  <div>
                    <Label>Full name</Label>
                    <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Kidus Paulos" />
                  </div>
                )}
                <div>
                  <Label>Email</Label>
                  <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" />
                </div>
                {mode !== "forgot" && (
                  <div>
                    <div className="flex items-center justify-between">
                      <Label>Password</Label>
                      {mode === "login" && (
                        <button type="button" className="text-xs font-semibold text-primary" onClick={() => setMode("forgot")}>
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Input
                        type={show ? "text" : "password"}
                        required
                        minLength={8}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
                      />
                      <button type="button" className="absolute right-3 top-2.5 text-muted-foreground" onClick={() => setShow((v) => !v)}>
                        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                  </div>
                )}
                <Button className="w-full" disabled={busy}>
                  {busy ? "Please wait…" : mode === "login" ? "Sign in" : mode === "signup" ? "Create account" : "Send reset link"}
                </Button>
              </form>
              {mode === "forgot" && (
                <button type="button" className="mt-3 w-full text-center text-sm text-muted-foreground" onClick={() => setMode("login")}>
                  Back to sign in
                </button>
              )}

              <p className="mt-5 text-center text-xs text-muted-foreground">
                By continuing you agree to the{" "}
                <Link href="/terms" className="text-primary underline-offset-2 hover:underline">
                  Terms
                </Link>{" "}
                and{" "}
                <Link href="/privacy" className="text-primary underline-offset-2 hover:underline">
                  Privacy
                </Link>{" "}
                policies.
              </p>
            </div>
        </div>
      </main>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={null}>
      <AuthPageInner />
    </Suspense>
  );
}
