"use client";

import { useEffect } from "react";
import { Button } from "@/design-system/core/Button";
import { ERROR_COPY } from "@/data/site";
import { ButtonVariant } from "@/models";

export type RouteErrorProps = {
  error: Error & { digest?: string };
  retry: () => void;
};

/**
 * What a page shows when it throws while rendering.
 *
 * AT THE ROOT, SO IT COVERS EVERY ROUTE: the site, the lab index and the bare lab apps
 * alike. It renders inside the root layout, so the stylesheet, the fonts and the toaster
 * are all still there. A failure in the root layout itself is global-error.tsx's job.
 *
 * THE MESSAGE IS NEVER SHOWN. In production a server error's message is replaced with a
 * digest anyway, and a client error's message is written for a developer. The visitor
 * gets the generic copy; the console gets the error and the digest that matches the
 * server log.
 *
 * `retry` re-fetches and re-renders the segment, which is the right default for this
 * site: most of what can fail here is a Spotify or last.fm read that may answer next time.
 */
const RouteError = ({ error, retry }: RouteErrorProps) => {
  useEffect(() => {
    console.error("[boundary]", error.digest ?? "", error);
  }, [error]);

  return (
    <main className="jk-error">
      <h1 className="jk-error__title">{ERROR_COPY.boundary_title}</h1>
      <p className="jk-error__body">{ERROR_COPY.boundary_body}</p>
      <Button variant={ButtonVariant.Primary} onClick={() => retry()}>
        {ERROR_COPY.boundary_retry}
      </Button>
    </main>
  );
};

export default RouteError;
