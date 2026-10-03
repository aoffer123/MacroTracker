"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { addDays, longDateLabel, relativeDayLabel, todayISO } from "@/lib/date";
import type { ISODate } from "@/lib/types";

export function DateNavigator({ date, onChange }: { date: ISODate; onChange: (d: ISODate) => void }) {
  const isToday = date === todayISO();
  return (
    <nav aria-label="Choose day" className="flex items-center justify-between gap-2 rounded-3xl bg-surface p-1.5 shadow-card">
      <button
        type="button"
        onClick={() => onChange(addDays(date, -1))}
        className="inline-flex h-11 items-center gap-1 rounded-2xl px-3 text-[14px] font-medium text-muted hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-brand-500"
      >
        <ChevronLeft className="size-5" aria-hidden />
        <span className="hidden sm:inline">Previous</span>
        <span className="sr-only sm:hidden">Previous day</span>
      </button>

      <div className="flex min-w-0 flex-col items-center">
        <span className="text-[16px] font-semibold" aria-live="polite">
          {relativeDayLabel(date)}
        </span>
        {isToday ? (
          <span className="text-[12px] text-muted">{longDateLabel(date)}</span>
        ) : (
          <button
            type="button"
            onClick={() => onChange(todayISO())}
            className="rounded-full px-2 text-[12px] font-semibold text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-brand-500"
          >
            Jump to today
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => onChange(addDays(date, 1))}
        className="inline-flex h-11 items-center gap-1 rounded-2xl px-3 text-[14px] font-medium text-muted hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-brand-500"
      >
        <span className="hidden sm:inline">Next</span>
        <span className="sr-only sm:hidden">Next day</span>
        <ChevronRight className="size-5" aria-hidden />
      </button>
    </nav>
  );
}
