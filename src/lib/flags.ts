/**
 * Small per-user, per-device flags (checklist progress, last quiz answers).
 * Stored in localStorage; everything works fine if storage is unavailable.
 */

const key = (userId: string, name: string) => `plateful:${userId}:${name}`;

export function readFlag(userId: string, name: string): boolean {
  try {
    return window.localStorage.getItem(key(userId, name)) === "1";
  } catch {
    return false;
  }
}

export function writeFlag(userId: string, name: string, value = true) {
  try {
    if (value) window.localStorage.setItem(key(userId, name), "1");
    else window.localStorage.removeItem(key(userId, name));
    window.dispatchEvent(new CustomEvent("plateful:flags"));
  } catch {
    /* ignore */
  }
}

export function readJSON<T>(userId: string, name: string): T | null {
  try {
    const raw = window.localStorage.getItem(key(userId, name));
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeJSON(userId: string, name: string, value: unknown) {
  try {
    window.localStorage.setItem(key(userId, name), JSON.stringify(value));
  } catch {
    /* ignore */
  }
}
