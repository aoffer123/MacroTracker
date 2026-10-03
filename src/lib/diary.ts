/**
 * Pure builders for diary records. The data provider calls these so record
 * construction (ids, snapshots, scaled nutrition) is never done in components.
 */

import { createId, nowISO } from "./id";
import { scaleNutritionByQuantity } from "./nutrition";
import type { DiaryEntry, Food, FoodSnapshot, ID, ISODate, Meal, MealItem, MealType } from "./types";

export function snapshotFood(food: Food | FoodSnapshot): FoodSnapshot {
  const { name, servingAmount, servingUnit, calories, protein, carbs, fat } = food;
  return { name, servingAmount, servingUnit, calories, protein, carbs, fat };
}

export interface NewEntryInput {
  userId: ID;
  date: ISODate;
  mealType: MealType;
  foodId: ID | null;
  food: FoodSnapshot;
  quantity: number;
  unit: string;
}

export function buildEntry(input: NewEntryInput, createdAt = nowISO()): DiaryEntry {
  return {
    id: createId("entry"),
    userId: input.userId,
    date: input.date,
    mealType: input.mealType,
    foodId: input.foodId,
    food: input.food,
    quantity: input.quantity,
    unit: input.unit,
    nutrition: scaleNutritionByQuantity(input.food, input.quantity, input.unit),
    createdAt,
  };
}

/** Returns an updated copy with nutrition recalculated. */
export function updateEntry(entry: DiaryEntry, patch: Partial<Pick<DiaryEntry, "quantity" | "unit" | "mealType" | "date">>): DiaryEntry {
  const next = { ...entry, ...patch };
  return { ...next, nutrition: scaleNutritionByQuantity(next.food, next.quantity, next.unit) };
}

/** Resolves a meal item to the latest saved food when it still exists. */
export function resolveMealItem(item: MealItem, foodsById: Map<ID, Food>): MealItem {
  const live = item.foodId ? foodsById.get(item.foodId) : undefined;
  return live ? { ...item, food: snapshotFood(live) } : item;
}

/** One diary entry per meal item, so each can be edited on its own later. */
export function expandMealToEntries(meal: Meal, foodsById: Map<ID, Food>, target: { userId: ID; date: ISODate; mealType: MealType }): DiaryEntry[] {
  const base = Date.now();
  return meal.items.map((raw, i) => {
    const item = resolveMealItem(raw, foodsById);
    return buildEntry(
      { ...target, foodId: item.foodId, food: item.food, quantity: item.quantity, unit: item.unit },
      new Date(base + i).toISOString(),
    );
  });
}

export function copyEntries(entries: DiaryEntry[], toDate: ISODate): DiaryEntry[] {
  const base = Date.now();
  return entries.map((e, i) => ({ ...e, id: createId("entry"), date: toDate, createdAt: new Date(base + i).toISOString() }));
}

/** Most recently logged distinct foods that still exist in My Foods. */
export function recentFoodIds(entries: DiaryEntry[], limit = 6): ID[] {
  const sorted = [...entries].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const ids: ID[] = [];
  for (const e of sorted) {
    if (e.foodId && !ids.includes(e.foodId)) ids.push(e.foodId);
    if (ids.length >= limit) break;
  }
  return ids;
}

/** Default quantity to suggest: what they logged last time, else one serving. */
export function lastUsedQuantity(entries: DiaryEntry[], food: Food): { quantity: number; unit: string } {
  const last = entries.filter((e) => e.foodId === food.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  return last ? { quantity: last.quantity, unit: last.unit } : { quantity: food.servingAmount, unit: food.servingUnit };
}
