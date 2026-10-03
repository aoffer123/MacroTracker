import type { ISODate } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");

export function toISODate(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayISO(): ISODate {
  return toISODate(new Date());
}

export function fromISODate(iso: ISODate): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(iso: ISODate, days: number): ISODate {
  const d = fromISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

/** "Today", "Yesterday", "Tomorrow", or "Wed, Oct 1". */
export function relativeDayLabel(iso: ISODate): string {
  const today = todayISO();
  if (iso === today) return "Today";
  if (iso === addDays(today, -1)) return "Yesterday";
  if (iso === addDays(today, 1)) return "Tomorrow";
  return fromISODate(iso).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

export function longDateLabel(iso: ISODate): string {
  return fromISODate(iso).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}
