"use client";

import { useEffect, useSyncExternalStore } from "react";
import { toastStore } from "@/client/toast";
import { ERROR_COPY } from "@/data/site";

/**
 * Whether an unhandled rejection is worth telling a visitor about.
 *
 * An abort is somebody navigating away or a component unmounting, which is the request
 * doing its job; remoteService already treats it as silence and this agrees.
 */
const isWorthReporting = (reason: unknown) =>
  !(reason instanceof DOMException && reason.name === "AbortError");

/**
 * The corner every unclaimed failure lands in. Mounted once, in the root layout.
 *
 * TWO WAYS IN. remoteService calls `toastStore.notify` for a request whose caller has no
 * inline place to say it failed. The window listeners below are the catch-all: any error
 * or rejected promise nothing else handled gets the generic sentence rather than nothing.
 *
 * AN ERROR EVENT WITH NO ERROR OBJECT IS SKIPPED. That is the shape of a cross-origin
 * "Script error." from an extension or an embed, and of the browser's ResizeObserver
 * loop notice; neither is this site failing, and toasting them would apologise for
 * somebody else's script.
 *
 * Render errors do not come through here. React catches those in error boundaries,
 * which is what app/error.tsx and app/global-error.tsx are for.
 */
export const Toaster = () => {
  const toasts = useSyncExternalStore(
    toastStore.subscribe,
    toastStore.snapshot,
    toastStore.serverSnapshot,
  );

  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      if (event.error) toastStore.notify(ERROR_COPY.toast_generic);
    };

    const onRejection = (event: PromiseRejectionEvent) => {
      if (isWorthReporting(event.reason)) toastStore.notify(ERROR_COPY.toast_generic);
    };

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);

    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  /* The container is always in the document and only the toasts come and go. Each toast
     is role="alert", so a screen reader announces it the moment it is inserted without
     the container having to be a live region of its own. */
  return (
    <div className="jk-toaster">
      {toasts.map((toast) => (
        <div key={toast.id} className="jk-toast" role="alert">
          <p className="jk-toast__message">{toast.message}</p>
          <button
            type="button"
            className="jk-toast__close"
            aria-label={ERROR_COPY.toast_dismiss}
            onClick={() => toastStore.dismiss(toast.id)}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
};
