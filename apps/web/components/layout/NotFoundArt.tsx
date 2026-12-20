import { ErrorLayout } from "@/components/errors/ErrorScreen";
import { SearchingScene } from "@/components/errors/scenes";
import { ButtonLink } from "@/components/ui/button-link";

/** 404: nothing lives at this address. */
export function NotFoundArt() {
  return (
    <ErrorLayout
      scene={<SearchingScene />}
      title="We can&rsquo;t find that page"
      actions={
        <>
          <ButtonLink href="/find" size="lg">Browse scholarships</ButtonLink>
          <ButtonLink href="/" variant="outline" size="lg">Go to the home page</ButtonLink>
        </>
      }
    >
      <p>The link may be old, or the listing may have closed and been removed.</p>
    </ErrorLayout>
  );
}
