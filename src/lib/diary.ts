/**
 * Pure builders for diary records. The data provider calls these so record
 * construction (ids, snapshots, scaled nutrition) is never done in components.
 */

import { createId, nowISO } from "./id";
import { mealServings } from "./meals";
import { scaleNutritionByQuantity } from "./nutrition";
import type { DiaryEntry, Food, FoodSnapshot, ID, ISODate, Meal, MealItem, MealType, LoggedMealGroup } from "./types";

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

/** Portion ingredients equally across the meal's yield, then multiply by servings eaten. */
export function portionMealItems(meal: Meal, foodsById: Map<ID, Food>, servingsToLog = 1): MealItem[] {
  if (!Number.isFinite(servingsToLog) || servingsToLog <= 0 || servingsToLog > 1000) {
    throw new Error("Choose a valid number of servings.");
  }
  const factor = servingsToLog / mealServings(meal);
  return meal.items.map((raw) => {
    const item = resolveMealItem(raw, foodsById);
    return { ...item, quantity: item.quantity * factor };
  });
}

/** One diary entry per ingredient, so each can be edited on its own later. */
export function expandMealToEntries(
  meal: Meal,
  foodsById: Map<ID, Food>,
  target: { userId: ID; date: ISODate; mealType: MealType },
  servingsToLog = 1,
): DiaryEntry[] {
  const base = Date.now();
  const mealGroup: LoggedMealGroup = { id: createId("meal-log"), name: meal.name, servings: servingsToLog, sourceMealId: meal.id };
  return portionMealItems(meal, foodsById, servingsToLog).map((item, i) => ({
    ...buildEntry(
      { ...target, foodId: item.foodId, food: item.food, quantity: item.quantity, unit: item.unit },
      new Date(base + i).toISOString(),
    ),
    mealGroup,
  }));
}

export function copyEntries(entries: DiaryEntry[], toDate: ISODate): DiaryEntry[] {
  const base = Date.now();
  const newGroupIds = new Map<string, string>();
  return entries.map((e, i) => {
    let mealGroup = e.mealGroup;
    if (mealGroup) {
      if (!newGroupIds.has(mealGroup.id)) newGroupIds.set(mealGroup.id, createId("meal-log"));
      mealGroup = { ...mealGroup, id: newGroupIds.get(mealGroup.id)! };
    }
    return { ...e, id: createId("entry"), date: toDate, mealGroup, createdAt: new Date(base + i).toISOString() };
  });
}

/** Scale every ingredient of a logged meal together. Keeps each food snapshot intact. */
export function resizeLoggedMeal(entries: DiaryEntry[], servings: number, mealType?: MealType): DiaryEntry[] {
  if (!entries.length) throw new Error("This logged meal has no ingredients.");
  if (!Number.isFinite(servings) || servings <= 0 || servings > 1000) throw new Error("Enter a valid serving amount.");
  const current = entries[0].mealGroup;
  if (!current || !(current.servings > 0)) throw new Error("This is not a grouped meal.");
  if (entries.some((entry) => entry.mealGroup?.id !== current.id)) throw new Error("Cannot resize unrelated entries.");
  const ratio = servings / current.servings;
  return entries.map((entry) => ({
    ...updateEntry(entry, { quantity: entry.quantity * ratio, mealType: mealType ?? entry.mealType }),
    mealGroup: { ...entry.mealGroup!, servings },
  }));
}

/** Preserve the original diary order while rendering each saved meal as one row. */
export type DiaryDisplayItem =
  | { kind: "food"; entry: DiaryEntry }
  | { kind: "meal"; group: LoggedMealGroup; entries: DiaryEntry[] };

export function groupDiaryDisplayEntries(entries: DiaryEntry[]): DiaryDisplayItem[] {
  const output: DiaryDisplayItem[] = [];
  const groups = new Map<string, Extract<DiaryDisplayItem, { kind: "meal" }>>();
  for (const entry of entries) {
    if (!entry.mealGroup) {
      output.push({ kind: "food", entry });
    } else {
      let group = groups.get(entry.mealGroup.id);
      if (!group) {
        group = { kind: "meal", group: entry.mealGroup, entries: [] };
        groups.set(entry.mealGroup.id, group);
        output.push(group);
      }
      group.entries.push(entry);
    }
  }
  return output;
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
