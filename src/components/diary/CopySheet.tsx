"use client";

import { useState } from "react";
import { addDays, relativeDayLabel, todayISO } from "@/lib/date";
import { MEAL_LABELS } from "@/lib/meals";
import { groupDiaryDisplayEntries } from "@/lib/diary";
import type { ISODate, MealType } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { Sheet } from "@/components/ui/Sheet";
import { cn } from "@/components/ui/cn";
import { useAppData } from "@/state/AppDataProvider";
import { useUI } from "@/state/UIProvider";

/** Copies one meal section, or the whole day, to another date. Nothing copies automatically. */
export function CopySheet({ date, mealType }: { date: ISODate; mealType?: MealType }) {
  const { entriesForDate, copyToDate, setDiaryDate } = useAppData();
  const { closeSheet, showToast } = useUI();
  const source = entriesForDate(date).filter((e) => !mealType || e.mealType === mealType);
  const itemCount = groupDiaryDisplayEntries(source).length;

  const today = todayISO();
  const suggestions = Array.from(new Set([addDays(date, 1), today, addDays(today, 1)])).filter((d) => d !== date);
  const [target, setTarget] = useState<ISODate>(suggestions[0]);
  const [error, setError] = useState<string>();

  const what = mealType ? MEAL_LABELS[mealType] : "this day";

  const copy = async () => {
    if (!target) return setError("Pick a date.");
    if (target === date) return setError("Choose a different day than the one you’re copying.");
    await copyToDate(source, target);
    closeSheet();
    showToast(`Copied ${itemCount} item${itemCount === 1 ? "" : "s"} to ${relativeDayLabel(target)}`, { label: "View", onClick: () => setDiaryDate(target) });
  };

  return (
    <Sheet
      open
      title={mealType ? `Copy ${MEAL_LABELS[mealType]}` : "Copy Day"}
      subtitle={`${itemCount} item${itemCount === 1 ? "" : "s"} from ${relativeDayLabel(date)}`}
      onClose={closeSheet}
      footer={
        <Button size="lg" block onClick={copy} disabled={!source.length}>
          Copy {what === "this day" ? "day" : what}
        </Button>
      }
    >
      <div className="grid gap-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Quick dates">
          {suggestions.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={target === d}
              onClick={() => {
                setTarget(d);
                setError(undefined);
              }}
              className={cn(
                "h-11 rounded-full border px-4 text-[14px] font-medium focus-visible:outline-2 focus-visible:outline-brand-500",
                target === d ? "border-brand-500 bg-brand-50 text-brand-700" : "border-line bg-surface hover:bg-canvas",
              )}
            >
              {relativeDayLabel(d)}
            </button>
          ))}
        </div>
        <TextField
          label="Or pick a date"
          type="date"
          value={target}
          onValueChange={(v) => {
            setTarget(v);
            setError(undefined);
          }}
          error={error}
        />
        <p className="text-sm text-muted">Items are added to the same meal sections on that day. Anything already logged there stays put.</p>
      </div>
    </Sheet>
  );
}
