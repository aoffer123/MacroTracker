/**
 * All nutrition math lives here. Components call these helpers and never do
 * their own arithmetic, so every number in the app comes from one place.
 */

import type { DiaryEntry, FoodSnapshot, MacroGoals, MealItem, MealType, Nutrition } from "./types";
import { MEAL_TYPES } from "./types";
import { convertQuantity } from "./units";

export const CALORIES_PER_GRAM = { protein: 4, carbs: 4, fat: 9 } as const;

export const ZERO_NUTRITION: Nutrition = { calories: 0, protein: 0, carbs: 0, fat: 0 };

/** calories = protein × 4 + carbs × 4 + fat × 9 */
export function calculateCaloriesFromMacros(macros: Pick<Nutrition, "protein" | "carbs" | "fat">): number {
  const raw =
    safe(macros.protein) * CALORIES_PER_GRAM.protein +
    safe(macros.carbs) * CALORIES_PER_GRAM.carbs +
    safe(macros.fat) * CALORIES_PER_GRAM.fat;
  return round(raw, 1);
}

/** Factor to multiply a food's per-serving values by for a logged quantity. */
export function getScaleFactor(food: Pick<FoodSnapshot, "servingAmount" | "servingUnit">, quantity: number, unit: string): number {
  if (!(food.servingAmount > 0) || !(quantity > 0)) return 0;
  const inServingUnits = convertQuantity(quantity, unit, food.servingUnit);
  // Incompatible units fall back to treating the quantity as-is in the food's unit.
  return (inServingUnits ?? quantity) / food.servingAmount;
}

/**
 * Scales a food to a quantity. 150 g of a food defined per 100 g → × 1.5.
 */
export function scaleNutritionByQuantity(food: FoodSnapshot, quantity: number, unit: string = food.servingUnit): Nutrition {
  const factor = getScaleFactor(food, quantity, unit);
  return {
    calories: round(food.calories * factor, 1),
    protein: round(food.protein * factor, 1),
    carbs: round(food.carbs * factor, 1),
    fat: round(food.fat * factor, 1),
  };
}

export function sumNutrition(list: Nutrition[]): Nutrition {
  const total = list.reduce(
    (acc, n) => ({
      calories: acc.calories + n.calories,
      protein: acc.protein + n.protein,
      carbs: acc.carbs + n.carbs,
      fat: acc.fat + n.fat,
    }),
    { ...ZERO_NUTRITION },
  );
  return {
    calories: round(total.calories, 1),
    protein: round(total.protein, 1),
    carbs: round(total.carbs, 1),
    fat: round(total.fat, 1),
  };
}

/** Totals for a saved meal's items, or for a diary meal section's entries. */
export function calculateMealTotals(items: Array<MealItem | DiaryEntry>): Nutrition {
  return sumNutrition(
    items.map((item) => ("nutrition" in item ? item.nutrition : scaleNutritionByQuantity(item.food, item.quantity, item.unit))),
  );
}

export function calculateDailyTotals(entries: DiaryEntry[]): Nutrition {
  return sumNutrition(entries.map((e) => e.nutrition));
}

export function groupEntriesByMeal(entries: DiaryEntry[]): Record<MealType, DiaryEntry[]> {
  const groups = Object.fromEntries(MEAL_TYPES.map((m) => [m, [] as DiaryEntry[]])) as Record<MealType, DiaryEntry[]>;
  for (const e of entries) groups[e.mealType].push(e);
  for (const m of MEAL_TYPES) groups[m].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return groups;
}

export interface Remaining {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

/** Goal minus consumed. Negative values mean the user is over. */
export function calculateRemainingMacros(goals: MacroGoals, consumed: Nutrition): Remaining {
  return {
    calories: round(goals.calorieGoal - consumed.calories, 1),
    protein: round(goals.proteinGoal - consumed.protein, 1),
    carbs: round(goals.carbGoal - consumed.carbs, 1),
    fat: round(goals.fatGoal - consumed.fat, 1),
  };
}

/** 0 to 1 progress, capped at 1, safe for zero goals. */
export function progress(consumed: number, goal: number): number {
  if (!(goal > 0)) return 0;
  return Math.min(1, Math.max(0, consumed / goal));
}

export function round(value: number, places = 0): number {
  const f = 10 ** places;
  return Math.round((value + Number.EPSILON) * f) / f;
}

/** Display helpers: whole calories, one decimal for grams when needed. */
export function formatCalories(value: number): string {
  return Math.round(value).toLocaleString("en-US");
}

export function formatGrams(value: number): string {
  const r = round(value, 1);
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

function safe(n: number): number {
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export type ZoneStatus = "none" | "under" | "zone" | "over";

/** "Close enough" counts: within 10% of a goal is in the zone. */
export const ZONE_TOLERANCE = 0.1;

export function zoneStatus(consumed: number, goal: number): ZoneStatus {
  if (!(goal > 0)) return "none";
  const r = consumed / goal;
  if (r < 1 - ZONE_TOLERANCE) return "under";
  if (r <= 1 + ZONE_TOLERANCE) return "zone";
  return "over";
}
