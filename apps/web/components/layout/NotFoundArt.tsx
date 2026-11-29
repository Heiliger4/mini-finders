import Link from "next/link";
import { Compass, Search } from "lucide-react";
import { BrandMark, Wordmark } from "@/components/brand/Wordmark";
import { Button } from "@/components/ui/button";

export function NotFoundArt() {
  return (
    <div className="page-shell relative overflow-hidden py-20 md:py-28">
      <div className="pointer-events-none absolute inset-0 mesh-hero" />
      <div className="relative mx-auto max-w-2xl text-center">
        <p className="font-display text-[7rem] font-extrabold leading-none tracking-tighter text-primary/15 md:text-[10rem]">
          404
        </p>
        <div className="absolute left-1/2 top-10 -translate-x-1/2 floaty">
          <BrandMark className="size-16 rounded-3xl shadow-2xl shadow-primary/30" />
        </div>
        <div className="mt-4 flex items-center justify-center gap-2">
          <Wordmark className="text-2xl" />
        </div>
        <h1 className="mt-6 font-display text-3xl font-extrabold tracking-tight md:text-4xl">
          This page wandered off the map
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground md:text-base">
          The URL does not match a scholarship, guide, or dashboard route. Try a fresh search, or head back to the catalogue.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/find">
            <Button>
              <Search className="size-4" /> Browse scholarships
            </Button>
          </Link>
          <Link href="/">
            <Button variant="outline">
              <Compass className="size-4" /> Home
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
