"use client";

import { useMemo } from "react";
import { resolveMealItem, portionMealItems } from "@/lib/diary";
import { calculateMealTotals } from "@/lib/nutrition";
import type { Food, ID, Meal } from "@/lib/types";

/** Meal items resolved against current foods, plus totals. */
export function useResolvedMeal(meal: Meal | undefined, foodsById: Map<ID, Food>, servingsToLog = 1) {
  return useMemo(() => {
    if (!meal) {
      const empty = { calories: 0, protein: 0, carbs: 0, fat: 0 };
      return { items: [], totals: empty, portionTotals: empty };
    }
    const items = meal.items.map((i) => resolveMealItem(i, foodsById));
    const portionTotals = calculateMealTotals(portionMealItems(meal, foodsById, servingsToLog));
    return { items, totals: calculateMealTotals(items), portionTotals };
  }, [meal, foodsById, servingsToLog]);
}
