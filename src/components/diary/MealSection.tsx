"use client";

import { BookmarkPlus, Copy, Plus } from "lucide-react";
import { MEAL_LABELS } from "@/lib/meals";
import { groupDiaryDisplayEntries } from "@/lib/diary";
import { calculateMealTotals, formatCalories } from "@/lib/nutrition";
import type { DiaryEntry, ISODate, MealType } from "@/lib/types";
import { Card } from "@/components/ui/Card";
import { useUI } from "@/state/UIProvider";
import { EntryRow } from "./EntryRow";
import { LoggedMealRow } from "./LoggedMealRow";

interface Props {
  mealType: MealType;
  date: ISODate;
  entries: DiaryEntry[];
}

export function MealSection({ mealType, date, entries }: Props) {
  const { openSheet } = useUI();

  const totals = calculateMealTotals(entries);
  const displayItems = groupDiaryDisplayEntries(entries);
  const label = MEAL_LABELS[mealType];
  const headingId = `meal-${mealType}-${date}`;
  const hasEntries = entries.length > 0;

  const macros = [
    {
      label: "Protein",
      value: totals.protein,
      color: "text-protein-ink",
    },
    {
      label: "Carbs",
      value: totals.carbs,
      color: "text-carbs-ink",
    },
    {
      label: "Fat",
      value: totals.fat,
      color: "text-fat-ink",
    },
  ];

  return (
    <Card className="overflow-hidden" role="region" aria-labelledby={headingId}>
      {/* MEAL SUMMARY */}
      <div className="px-4 pb-4 pt-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3
              id={headingId}
              className="text-[18px] font-bold tracking-tight text-ink"
            >
              {label}
            </h3>

            {hasEntries && (
              <p className="mt-0.5 text-[12px] text-muted">
                {displayItems.length} {displayItems.length === 1 ? "item" : "items"}{" "}
                logged
              </p>
            )}
          </div>

          {/* Calorie total */}
          <div className="flex shrink-0 items-baseline gap-1">
            <span className="tabular text-[22px] font-bold leading-none tracking-tight text-ink">
              {formatCalories(totals.calories)}
            </span>
            <span className="text-[12px] text-muted">cal</span>
          </div>
        </div>

        {/* MACROS - CLEAN THREE COLUMN LAYOUT */}
        {hasEntries && (
          <div className="mt-4 grid grid-cols-3 border-t border-line pt-3">
            {macros.map((macro, index) => (
              <div
                key={macro.label}
                className={`
                  min-w-0
                  ${index === 0 ? "pr-3" : ""}
                  ${index === 1 ? "border-l border-line px-3" : ""}
                  ${index === 2 ? "border-l border-line pl-3" : ""}
                `}
              >
                <p className="text-[12px] font-medium text-muted">
                  {macro.label}
                </p>

                <p
                  className={`tabular mt-1 text-[19px] font-bold leading-none ${macro.color}`}
                >
                  {Math.round(macro.value * 10) / 10}
                  <span className="ml-0.5 text-[12px] font-medium text-muted">
                    g
                  </span>
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* FOOD ENTRIES */}
      {hasEntries ? (
        <ul className="divide-y divide-line border-t border-line">
          {displayItems.map((item) => item.kind === "food"
            ? <EntryRow key={item.entry.id} entry={item.entry} />
            : <LoggedMealRow key={item.group.id} group={item.group} entries={item.entries} />)}
        </ul>
      ) : (
        <p className="border-t border-line px-4 py-3 text-[13px] text-muted">
          No foods logged yet.
        </p>
      )}

      {/* MEAL ACTIONS */}
      <div className="flex items-center justify-between gap-1 border-t border-line px-2 py-2">
        <button
          type="button"
          onClick={() =>
            openSheet({
              kind: "addFood",
              date,
              mealType,
            })
          }
          aria-label={`Add food to ${label}`}
          className="inline-flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl px-2 text-[12px] font-semibold text-brand-700 transition-colors hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-500 sm:px-3 sm:text-[14px]"
        >
          <Plus className="size-4 shrink-0" aria-hidden />
          Add Food
        </button>

        <button
          type="button"
          onClick={() =>
            openSheet({
              kind: "addMeal",
              date,
              mealType,
            })
          }
          aria-label={`Add saved meal to ${label}`}
          className="inline-flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl px-2 text-[12px] font-medium text-muted transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-brand-500 sm:px-3 sm:text-[14px]"
        >
          <BookmarkPlus className="size-4 shrink-0" aria-hidden />
          Saved Meal
        </button>

        {hasEntries && (
          <button
            type="button"
            onClick={() =>
              openSheet({
                kind: "copy",
                date,
                mealType,
              })
            }
            aria-label={`Copy ${label} to another day`}
            className="inline-flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl px-2 text-[12px] font-medium text-muted transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-brand-500 sm:px-3 sm:text-[14px]"
          >
            <Copy className="size-4 shrink-0" aria-hidden />
            Copy
          </button>
        )}
      </div>
    </Card>
  );
}
