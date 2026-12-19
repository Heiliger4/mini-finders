import { ButtonLink } from "@/components/ui/button-link";

export function NotFoundArt() {
  return (
    <div className="page-shell py-24 md:py-36">
      <div className="max-w-xl">
        <p className="text-sm font-medium text-muted-foreground">Error 404</p>
        <h1 className="heading-page mt-3">We can&apos;t find that page</h1>
        <p className="lede mt-4">The link may be old, or the listing may have closed and been removed. The catalogue is a good place to start again.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/find" size="lg">
            Browse scholarships
          </ButtonLink>
          <ButtonLink href="/" variant="outline" size="lg">
            Go to the home page
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
