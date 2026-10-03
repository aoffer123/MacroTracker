"use client";

import { useMemo } from "react";
import { resolveMealItem } from "@/lib/diary";
import { calculateMealTotals } from "@/lib/nutrition";
import type { Food, ID, Meal } from "@/lib/types";

/** Meal items resolved against current foods, plus totals. */
export function useResolvedMeal(meal: Meal | undefined, foodsById: Map<ID, Food>) {
  return useMemo(() => {
    if (!meal) return { items: [], totals: { calories: 0, protein: 0, carbs: 0, fat: 0 } };
    const items = meal.items.map((i) => resolveMealItem(i, foodsById));
    return { items, totals: calculateMealTotals(items) };
  }, [meal, foodsById]);
}
