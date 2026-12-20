"use client";

import { useEffect } from "react";
import { BoardScene } from "@/components/errors/scenes";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";

export type ErrorProps = { error: Error & { digest?: string }; retry: () => void };

/** Shared by every error page: a picture, what happened, and what to do next. */
export function ErrorLayout({ scene, title, children, actions }: { scene: React.ReactNode; title: string; children: React.ReactNode; actions: React.ReactNode }) {
  return (
    <div className="page-shell grid min-h-[70dvh] place-items-center py-16 text-center">
      <div className="w-full max-w-xl">
        {scene}
        <h1 className="heading-page mt-10">{title}</h1>
        <div className="lede mx-auto mt-4 max-w-md">{children}</div>
        <div className="mt-8 flex flex-wrap justify-center gap-3">{actions}</div>
      </div>
    </div>
  );
}

// A tab left open across an update asks for files that no longer exist. Loading the page again
// is the whole fix, so do it for them, once.
const OLD_VERSION = /ChunkLoadError|Loading (CSS )?chunk|Failed to load chunk|dynamically imported module|Importing a module script failed/i;
function reloadedForUpdate(error: Error) {
  if (!navigator.onLine || !OLD_VERSION.test(`${error.name} ${error.message}`)) return false;
  try {
    if (Date.now() - Number(sessionStorage.getItem("finders-reloaded")) < 60_000) return false;
    sessionStorage.setItem("finders-reloaded", String(Date.now()));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}

/** 500: something broke on our side, or while drawing the page. */
export function ErrorScreen({ error, retry, title = "This page is running late", body = "Something went wrong on our side, not yours. Try again in a moment.", home = { href: "/", label: "Go to the home page" } }: ErrorProps & { title?: string; body?: string; home?: { href: string; label: string } }) {
  useEffect(() => {
    if (!reloadedForUpdate(error)) console.error(error);
  }, [error]);
  // The connection was the cause, and it is back.
  useEffect(() => {
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [retry]);
  return (
    <div role="alert">
      <ErrorLayout
        scene={<BoardScene />}
        title={title}
        actions={
          <>
            <Button size="lg" onClick={() => retry()}>Try again</Button>
            <ButtonLink href={home.href} variant="outline" size="lg">{home.label}</ButtonLink>
          </>
        }
      >
        <p>{body}</p>
        {error.digest && (
          <p className="mt-3 text-sm">
            If it keeps happening, <a href="/contact" className="font-medium text-primary underline underline-offset-4">tell us</a> and include the code {error.digest}.
          </p>
        )}
      </ErrorLayout>
    </div>
  );
}
