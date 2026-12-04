import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TOAST_DURATION_MS, TOAST_LIMIT } from "@/constants";

/* The store keeps its queue in module scope, so every test loads a fresh copy rather
   than inheriting the toasts the previous one left up. */
const freshStore = async () => {
  vi.resetModules();
  return (await import("@/client/toast")).toastStore;
};

const messages = (store: Awaited<ReturnType<typeof freshStore>>) =>
  store.snapshot().map((toast) => toast.message);

describe("toastStore", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows a message and takes it down after the duration", async () => {
    const store = await freshStore();

    store.notify("broke");
    expect(messages(store)).toEqual(["broke"]);

    vi.advanceTimersByTime(TOAST_DURATION_MS - 1);
    expect(messages(store)).toEqual(["broke"]);

    vi.advanceTimersByTime(1);
    expect(messages(store)).toEqual([]);
  });

  it("ignores an empty message, which is an aborted request", async () => {
    const store = await freshStore();

    store.notify("");
    expect(store.snapshot()).toEqual([]);
  });

  it("drops a duplicate while the first is still up, and allows it once gone", async () => {
    const store = await freshStore();

    store.notify("broke");
    store.notify("broke");
    expect(messages(store)).toEqual(["broke"]);

    vi.advanceTimersByTime(TOAST_DURATION_MS);
    store.notify("broke");
    expect(messages(store)).toEqual(["broke"]);
  });

  it("pushes the oldest off past the limit", async () => {
    const store = await freshStore();
    const sent = Array.from({ length: TOAST_LIMIT + 1 }, (_, index) => `failure ${index}`);

    sent.forEach((message) => store.notify(message));
    expect(messages(store)).toEqual(sent.slice(1));
  });

  it("dismisses one early and leaves the rest alone", async () => {
    const store = await freshStore();

    store.notify("first");
    store.notify("second");
    store.dismiss(store.snapshot()[0].id);

    expect(messages(store)).toEqual(["second"]);
  });

  it("tells subscribers about every change and stops after unsubscribing", async () => {
    const store = await freshStore();
    const listener = vi.fn();

    const unsubscribe = store.subscribe(listener);
    store.notify("broke");
    store.dismiss(store.snapshot()[0].id);
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    store.notify("again");
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("hands React a new array on change and the same one otherwise", async () => {
    const store = await freshStore();

    const before = store.snapshot();
    expect(store.snapshot()).toBe(before);

    store.notify("broke");
    expect(store.snapshot()).not.toBe(before);
  });
});
