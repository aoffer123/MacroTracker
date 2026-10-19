/**
 * A tiny bridge so data-layer failures can show a toast without the data
 * provider knowing about the UI.
 */

export const ERROR_EVENT = "plateful:error";

const REPORTED = Symbol.for("plateful.reported");

export function errorMessage(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  return "Something went wrong. Please try again.";
}

export function reportError(err: unknown) {
  if (typeof window === "undefined") return;
  if (err && typeof err === "object") (err as Record<symbol, boolean>)[REPORTED] = true;
  window.dispatchEvent(new CustomEvent<string>(ERROR_EVENT, { detail: errorMessage(err) }));
}

/** True for errors already shown to the user (so they aren't logged as crashes). */
export function wasReported(err: unknown): boolean {
  return Boolean(err && typeof err === "object" && (err as Record<symbol, boolean>)[REPORTED]);
}
