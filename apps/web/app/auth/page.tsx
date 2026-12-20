"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSearchParams } from "@/lib/navigation";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, CircleAlert, Eye, EyeOff, Loader2, LockKeyhole, Mail, MailCheck, UserRound } from "lucide-react";
import { AuthAside } from "@/components/auth/AuthAside";
import { AuthField, PasswordMeter } from "@/components/auth/AuthField";
import { BrandMark, Wordmark } from "@/components/brand/Wordmark";
import { GoogleIcon } from "@/components/brand/GoogleIcon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  // Where to go afterwards. Only a page of this site: another address would be a trap.
  const wanted = searchParams.get("next") ?? "";
  const after = /^\/[a-z0-9]/i.test(wanted) ? wanted : "/dashboard";
  const [mode, setMode] = useState<"login" | "signup" | "forgot">(
    searchParams.get("mode") === "signup" ? "signup" : "login",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string; form?: string }>({});
  const [capsLock, setCapsLock] = useState(false);
  const [resetSentTo, setResetSentTo] = useState<string | null>(null);

  function switchMode(next: "login" | "signup" | "forgot") {
    setMode(next);
    setErrors({});
    setResetSentTo(null);
  }

  /** Problems we can name before asking the server, shown beside the field they belong to. */
  function validate() {
    const found: typeof errors = {};
    if (mode === "signup" && !name.trim()) found.name = "Enter your name.";
    if (!email.trim()) found.email = "Enter your email address.";
    else if (!/^\S+@\S+\.\S+$/.test(email.trim())) found.email = "Enter a full email address, like you@email.com.";
    if (mode !== "forgot") {
      if (!password) found.password = "Enter your password.";
      else if (mode === "signup" && password.length < 8) found.password = `Use at least 8 characters. You have ${password.length}.`;
    }
    setErrors(found);
    const first = (["name", "email", "password"] as const).find((k) => found[k]);
    if (first) document.getElementById(`auth-${first}`)?.focus();
    return !first;
  }

  useEffect(() => {
    if (loading) return;
    if (me) {
      toast.info("You're already logged in.");
      router.replace(after);
      return;
    }
    if (searchParams.get("mode") === "signup") setMode("signup");
    const code = searchParams.get("error");
    if (!code) return;

    console.error("[Auth] OAuth callback returned error code:", code);
    setErrors({ form: ERROR_COPY[code] ?? "Sign-in did not complete. Please try again." });
    setGoogleBusy(false);
    const url = new URL(window.location.href);
    url.searchParams.delete("error");
    window.history.replaceState({}, "", `${url.pathname}${url.search}`);
  }, [me, loading, router, searchParams, after]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (me) {
      toast.info("You're already logged in.");
      router.replace(after);
      return;
    }
    if (!validate()) return;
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
        setResetSentTo(email.trim());
      } else if (mode === "signup") {
        const res = await authClient.signUp.email({ email, password, name });
        if (res.error) {
          throw new Error(res.error?.message || res.error?.statusText || "Failed to create account. Email may already be registered.");
        }
        toast.success("Account created successfully!");
        await refresh();
        window.location.href = after;
      } else {
        const res = await authClient.signIn.email({ email, password });
        if (res.error) {
          throw new Error(res.error?.message || res.error?.statusText || "Invalid email or password.");
        }
        toast.success("Welcome back!");
        await refresh();
        window.location.href = after;
      }
    } catch (err) {
      const msg = err instanceof Error && err.message?.trim() ? err.message : "Something went wrong. Please try again.";
      setErrors({ form: msg });
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    if (me) {
      toast.info("You're already logged in.");
      router.replace(after);
      return;
    }
    if (googleBusy) return;
    setGoogleBusy(true);
    try {
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const res = await authClient.signIn.social({
        provider: "google",
        callbackURL: `${origin}${after}`,
        errorCallbackURL: `${origin}/auth`,
      });
      if (res.error) {
        throw new Error(res.error?.message || res.error?.statusText || "Google sign-in failed.");
      }
    } catch (err) {
      const msg = err instanceof Error && err.message?.trim() ? err.message : "Google sign-in failed. Please try again.";
      setErrors({ form: msg });
      setGoogleBusy(false);
    }
  }

  const clear = (field: keyof typeof errors) => setErrors((e) => ({ ...e, [field]: undefined, form: undefined }));
  const heading = mode === "login" ? "Welcome back" : mode === "signup" ? "Create your account" : "Reset your password";
  const intro =
    mode === "login"
      ? "Sign in to continue with your applications."
      : mode === "signup"
        ? "Free to start, with no card needed."
        : "Enter the email you signed up with and we will send you a link.";

  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <AuthAside />

      <div className="flex min-w-0 flex-col">
        <header className="flex items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" className="inline-flex items-center gap-2.5 lg:hidden" aria-label="Finders home">
            <BrandMark className="size-8" />
            <Wordmark className="text-xl" />
          </Link>
          <Link
            href="/"
            className="hidden h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:inline-flex"
          >
            <ArrowLeft className="size-4" /> Back to site
          </Link>
          <ThemeSwitcher />
        </header>

        <main className="flex flex-1 items-center justify-center px-5 pb-14 pt-4 sm:px-8">
          <div className="w-full max-w-[420px]">
            {resetSentTo ? (
              <div role="status">
                <span className="grid size-12 place-items-center rounded-xl bg-primary-soft text-primary">
                  <MailCheck className="size-6" />
                </span>
                <h1 className="mt-6 font-serif text-[2.25rem] font-medium leading-tight tracking-tight">Check your email</h1>
                <p className="mt-3 text-base leading-relaxed text-muted-foreground">
                  If <span className="font-medium text-foreground">{resetSentTo}</span> has an account, a reset link is on its way. It can
                  take a minute, and it may land in spam.
                </p>
                <Button size="lg" className="mt-8 w-full" onClick={() => switchMode("login")}>
                  Back to sign in
                </Button>
                <button
                  type="button"
                  onClick={() => setResetSentTo(null)}
                  className="mt-5 w-full cursor-pointer text-center text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                  Use a different email
                </button>
              </div>
            ) : (
              <>
                {mode === "forgot" ? (
                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                    className="mb-8 inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <ArrowLeft className="size-4" /> Back to sign in
                  </button>
                ) : (
                  <div role="group" aria-label="Sign in or create an account" className="mb-9 grid grid-cols-2 rounded-lg bg-muted p-1">
                    {(["login", "signup"] as const).map((id) => (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={mode === id}
                        onClick={() => switchMode(id)}
                        className={cn(
                          "h-10 cursor-pointer rounded-md text-sm font-semibold transition-colors",
                          mode === id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {id === "login" ? "Sign in" : "Create account"}
                      </button>
                    ))}
                  </div>
                )}

                <h1 className="font-serif text-[2.25rem] font-medium leading-tight tracking-tight">{heading}</h1>
                <p className="mt-2 text-balance text-base leading-relaxed text-muted-foreground">{intro}</p>

                {errors.form && (
                  <p role="alert" className="mt-6 flex gap-3 rounded-lg border border-urgent/30 bg-urgent/8 px-4 py-3 text-sm leading-relaxed text-urgent">
                    <CircleAlert className="mt-0.5 size-4 shrink-0" />
                    {errors.form}
                  </p>
                )}

                {mode !== "forgot" && (
                  <>
                    <Button type="button" variant="outline" size="lg" onClick={() => void google()} disabled={googleBusy || busy} className="mt-7 w-full gap-3">
                      {googleBusy ? <Loader2 className="size-[18px] animate-spin" /> : <GoogleIcon className="size-[18px]" />}
                      {googleBusy ? "Opening Google…" : "Continue with Google"}
                    </Button>
                    <div className="my-6 flex items-center gap-4 text-[13px] text-muted-foreground">
                      <span className="h-px flex-1 bg-border" />
                      or with email
                      <span className="h-px flex-1 bg-border" />
                    </div>
                  </>
                )}

                <form noValidate className={cn("space-y-5", mode === "forgot" && "mt-7")} onSubmit={(e) => void onSubmit(e)}>
                  {mode === "signup" && (
                    <AuthField id="auth-name" label="Full name" error={errors.name} icon={UserRound}>
                      {(p) => (
                        <Input
                          {...p}
                          autoComplete="name"
                          value={name}
                          onChange={(e) => {
                            setName(e.target.value);
                            clear("name");
                          }}
                        />
                      )}
                    </AuthField>
                  )}
                  <AuthField id="auth-email" label="Email" error={errors.email} icon={Mail}>
                    {(p) => (
                      <Input
                        {...p}
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        placeholder="you@email.com"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          clear("email");
                        }}
                      />
                    )}
                  </AuthField>
                  {mode !== "forgot" && (
                    <AuthField
                      id="auth-password"
                      label="Password"
                      error={errors.password}
                      hint={capsLock ? "Caps Lock is on." : undefined}
                      icon={LockKeyhole}
                      action={
                        mode === "login" ? (
                          <button
                            type="button"
                            className="cursor-pointer text-[13px] font-medium text-primary underline-offset-4 hover:underline"
                            onClick={() => switchMode("forgot")}
                          >
                            Forgot password?
                          </button>
                        ) : null
                      }
                      trailing={
                        <button
                          type="button"
                          aria-label={show ? "Hide password" : "Show password"}
                          aria-pressed={show}
                          className="absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 cursor-pointer place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                          onClick={() => setShow((v) => !v)}
                        >
                          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                        </button>
                      }
                    >
                      {(p) => (
                        <Input
                          {...p}
                          type={show ? "text" : "password"}
                          autoComplete={mode === "signup" ? "new-password" : "current-password"}
                          value={password}
                          onChange={(e) => {
                            setPassword(e.target.value);
                            clear("password");
                          }}
                          onKeyUp={(e) => setCapsLock(e.getModifierState?.("CapsLock") ?? false)}
                          onBlur={() => setCapsLock(false)}
                          className={cn(p.className, "pr-12")}
                        />
                      )}
                    </AuthField>
                  )}
                  {mode === "signup" && !errors.password && <PasswordMeter value={password} />}
                  <Button size="lg" className="w-full" disabled={busy || googleBusy}>
                    {busy && <Loader2 className="size-4 animate-spin" />}
                    {mode === "login"
                      ? busy ? "Signing in…" : "Sign in"
                      : mode === "signup"
                        ? busy ? "Creating your account…" : "Create account"
                        : busy ? "Sending…" : "Send reset link"}
                  </Button>
                </form>

                {mode !== "forgot" && (
                  <p className="mt-6 text-center text-[13px] leading-relaxed text-muted-foreground">
                    By continuing you agree to our{" "}
                    <Link href="/terms" className="font-medium text-foreground underline decoration-input underline-offset-4 hover:decoration-current">
                      terms
                    </Link>{" "}
                    and{" "}
                    <Link href="/privacy" className="font-medium text-foreground underline decoration-input underline-offset-4 hover:decoration-current">
                      privacy policy
                    </Link>
                    .
                  </p>
                )}
              </>
            )}
          </div>
        </main>

        <footer className="px-5 pb-6 text-center text-[13px] text-muted-foreground sm:px-8">
          Trouble signing in?{" "}
          <Link href="/contact" className="font-medium text-primary underline-offset-4 hover:underline">
            Contact us
          </Link>
        </footer>
      </div>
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
