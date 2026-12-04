import { TOAST_DURATION_MS, TOAST_LIMIT } from "@/constants";
import type { Toast } from "@/models";

/**
 * The toast queue, and the only way to put a message on screen from anywhere.
 *
 * A MODULE, NOT A CONTEXT. `notify` has to be callable from remoteService and from a
 * window error listener, neither of which is a component and neither of which can call
 * a hook. A plain store that React reads through useSyncExternalStore gives every caller
 * the same door with no provider to thread through the tree. The Toaster in the root
 * layout is the one reader.
 *
 * DUPLICATES ARE DROPPED WHILE THE FIRST IS STILL UP. A failure that repeats, a retry
 * loop or a burst of rejections, would otherwise fill the corner with the same
 * sentence. Once it has gone, the same message can come back.
 */

let toasts: Toast[] = [];
let last_id = 0;

const listeners = new Set<() => void>();
const timers = new Map<number, ReturnType<typeof setTimeout>>();

/** What the server renders: nothing, and the same nothing every time, as React requires. */
const EMPTY: Toast[] = [];

const emit = () => listeners.forEach((listener) => listener());

const clearTimer = (id: number) => {
  clearTimeout(timers.get(id));
  timers.delete(id);
};

/** Takes one toast down early. A no-op for an id that has already gone. */
const dismiss = (id: number) => {
  const remaining = toasts.filter((toast) => toast.id !== id);
  if (remaining.length === toasts.length) return;

  clearTimer(id);
  toasts = remaining;
  emit();
};

/**
 * Shows a message. An empty one is ignored, which is what lets a caller pass an
 * aborted request's blank error straight through without checking it first.
 */
const notify = (message: string) => {
  if (!message || toasts.some((toast) => toast.message === message)) return;

  last_id += 1;
  const id = last_id;

  /* Past the limit the oldest go, and their timers with them, so a toast pushed off
     early cannot fire a dismiss later against an id that is already gone. */
  const queued = [...toasts, { id, message }];
  const evicted = queued.slice(0, Math.max(0, queued.length - TOAST_LIMIT));
  evicted.forEach((toast) => clearTimer(toast.id));

  toasts = queued.slice(evicted.length);
  timers.set(id, setTimeout(() => dismiss(id), TOAST_DURATION_MS));
  emit();
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const snapshot = () => toasts;

const serverSnapshot = () => EMPTY;

export const toastStore = {
  notify,
  dismiss,
  subscribe,
  snapshot,
  serverSnapshot,
};
