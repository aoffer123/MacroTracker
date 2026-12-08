"use client";

import type { ReactNode } from "react";
import { formatCalories } from "@/lib/nutrition";
import { mealServings } from "@/lib/meals";
import type { Meal } from "@/lib/types";
import { formatQuantity } from "@/lib/units";
import { MacroInline } from "@/components/ui/MacroInline";
import { useAppData } from "@/state/AppDataProvider";
import { useResolvedMeal } from "./useResolvedMeal";

/** Saved meal summary: name, contents preview, totals, and an action slot. */
export function MealCard({ meal, onOpen, action, showItems }: { meal: Meal; onOpen?: () => void; action?: ReactNode; showItems?: boolean }) {
  const { foodsById } = useAppData();
  const { items, portionTotals } = useResolvedMeal(meal, foodsById);
  const servings = mealServings(meal);
  const summary = items.map((i) => i.food.name).join(", ");

  const body = (
    <>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold">{meal.name}</p>
        {!showItems && <p className="mt-0.5 truncate text-[12.5px] text-muted">{summary || "No foods yet"}</p>}
        {servings > 1 && <p className="mt-0.5 text-[11.5px] text-muted">Makes {servings} servings · nutrition per serving</p>}
        <MacroInline n={portionTotals} className="mt-1" />
      </div>
      <span className="tabular shrink-0 text-right">
        <span className="block text-[15px] font-semibold">{formatCalories(portionTotals.calories)}</span>
        <span className="block text-[11px] text-muted">cal</span>
      </span>
    </>
  );

  return (
    <li className="overflow-hidden rounded-3xl bg-surface shadow-card">
      <div className="flex items-center">
        {onOpen ? (
          <button
            type="button"
            onClick={onOpen}
            className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3.5 text-left hover:bg-canvas/60 focus-visible:bg-canvas focus-visible:outline-none"
          >
            {body}
          </button>
        ) : (
          <div className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3.5">{body}</div>
        )}
        {action && <div className="pr-3">{action}</div>}
      </div>
      {showItems && (
        <ul className="border-t border-line px-4 py-2 text-[13.5px]">
          {items.map((i) => (
            <li key={i.id} className="flex justify-between gap-3 py-1">
              <span className="truncate">{i.food.name}</span>
              <span className="shrink-0 text-muted">{formatQuantity(i.quantity, i.unit)}</span>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
