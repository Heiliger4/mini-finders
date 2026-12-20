// The last resort: Next sends this ready-made page when the server could not draw one at all.
import Head from "next/head";
import { ErrorLayout } from "@/components/errors/ErrorScreen";
import { BoardScene } from "@/components/errors/scenes";
import { useStoredTheme } from "@/components/errors/useStoredTheme";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";

export default function ServerError() {
  useStoredTheme();
  return (
    <>
      <Head>
        <title>Something went wrong | Finders</title>
      </Head>
      <ErrorLayout
        scene={<BoardScene />}
        title="This page is running late"
        actions={
          <>
            <Button size="lg" onClick={() => window.location.reload()}>Try again</Button>
            <ButtonLink href="/" variant="outline" size="lg">Go to the home page</ButtonLink>
          </>
        }
      >
        <p>Something went wrong on our side, not yours. Try again in a moment.</p>
      </ErrorLayout>
    </>
  );
}
