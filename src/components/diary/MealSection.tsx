"use client";

import { BookmarkPlus, Copy, Plus } from "lucide-react";
import { MEAL_LABELS } from "@/lib/meals";
import { calculateMealTotals, formatCalories } from "@/lib/nutrition";
import type { DiaryEntry, ISODate, MealType } from "@/lib/types";
import { Card } from "@/components/ui/Card";
import { MacroInline } from "@/components/ui/MacroInline";
import { useUI } from "@/state/UIProvider";
import { EntryRow } from "./EntryRow";

interface Props {
  mealType: MealType;
  date: ISODate;
  entries: DiaryEntry[];
}

export function MealSection({ mealType, date, entries }: Props) {
  const { openSheet } = useUI();
  const totals = calculateMealTotals(entries);
  const label = MEAL_LABELS[mealType];
  const headingId = `meal-${mealType}-${date}`;

  return (
    <Card className="overflow-hidden" role="region" aria-labelledby={headingId}>
      <div className="flex items-start justify-between gap-3 px-4 pb-2 pt-4">
        <div className="min-w-0">
          <h3 id={headingId} className="text-[17px] font-semibold">
            {label}
          </h3>
          {entries.length > 0 && <MacroInline n={totals} className="mt-0.5" />}
        </div>
        <p className="tabular shrink-0 text-right">
          <span className="text-[17px] font-semibold">{formatCalories(totals.calories)}</span>
          <span className="ml-1 text-[12px] text-muted">cal</span>
        </p>
      </div>

      {entries.length > 0 ? (
        <ul className="divide-y divide-line border-t border-line">
          {entries.map((e) => (
            <EntryRow key={e.id} entry={e} />
          ))}
        </ul>
      ) : (
        <p className="px-4 pb-1 text-sm text-muted">No foods logged for {label.toLowerCase()} yet.</p>
      )}

      <div className="flex items-center gap-1 px-2 py-2">
        <button
          type="button"
          onClick={() => openSheet({ kind: "addFood", date, mealType })}
          aria-label={`Add food to ${label}`}
          className="inline-flex h-11 items-center gap-1.5 rounded-2xl px-3 text-[14px] font-semibold text-brand-700 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-500"
        >
          <Plus className="size-4" aria-hidden /> Add Food
        </button>
        <button
          type="button"
          onClick={() => openSheet({ kind: "addMeal", date, mealType })}
          aria-label={`Add saved meal to ${label}`}
          className="inline-flex h-11 items-center gap-1.5 rounded-2xl px-3 text-[14px] font-medium text-muted hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-brand-500"
        >
          <BookmarkPlus className="size-4" aria-hidden /> Saved Meal
        </button>
        {entries.length > 0 && (
          <button
            type="button"
            onClick={() => openSheet({ kind: "copy", date, mealType })}
            aria-label={`Copy ${label} to another day`}
            className="ml-auto inline-flex h-11 items-center gap-1.5 rounded-2xl px-3 text-[14px] font-medium text-muted hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-brand-500"
          >
            <Copy className="size-4" aria-hidden /> Copy
          </button>
        )}
      </div>
    </Card>
  );
}
