"use client";

import { useEffect } from "react";
import { Button } from "@/design-system/core/Button";
import { ERROR_COPY } from "@/data/site";
import { ButtonVariant } from "@/models";
import type { RouteErrorProps } from "./error";
import "../styles/globals.scss";

/**
 * The last resort: what renders when the root layout itself throws.
 *
 * IT REPLACES THE WHOLE DOCUMENT, so it brings its own <html> and <body> and imports
 * the stylesheet itself; Next does not carry the root layout's over. The next/font
 * variables are not here either, so the type falls back down its stacks to the system
 * faces. That is fine for a page whose whole job is one sentence and a button.
 *
 * Same copy and same shape as app/error.tsx, deliberately, so a visitor cannot tell
 * which of the two caught it.
 */
const GlobalError = ({ error, retry }: RouteErrorProps) => {
  useEffect(() => {
    console.error("[global boundary]", error.digest ?? "", error);
  }, [error]);

  return (
    <html lang="en">
      <body>
        <title>{ERROR_COPY.boundary_title}</title>
        <main className="jk-error">
          <h1 className="jk-error__title">{ERROR_COPY.boundary_title}</h1>
          <p className="jk-error__body">{ERROR_COPY.boundary_body}</p>
          <Button variant={ButtonVariant.Primary} onClick={() => retry()}>
            {ERROR_COPY.boundary_retry}
          </Button>
        </main>
      </body>
    </html>
  );
};

export default GlobalError;
