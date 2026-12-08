/**
 * Backup files: export a user's data to JSON and import it into any account
 * (this device or the cloud). Pure functions, no storage access.
 */

import { createId, nowISO } from "./id";
import { scaleNutritionByQuantity } from "./nutrition";
import { MEAL_TYPES, type DiaryEntry, type Food, type FoodSnapshot, type ID, type Meal, type MealItem, type User } from "./types";

export const BACKUP_APP = "plateful";
export const BACKUP_VERSION = 1;

type Unowned<T> = Omit<T, "userId">;

export interface Backup {
  app: typeof BACKUP_APP;
  version: number;
  exportedAt: string;
  profile: Pick<User, "displayName" | "calorieGoal" | "proteinGoal" | "carbGoal" | "fatGoal" | "weight" | "targetWeight">;
  foods: Unowned<Food>[];
  meals: Unowned<Meal>[];
  entries: Unowned<DiaryEntry>[];
}

const strip = <T extends { userId: ID }>({ userId: _omit, ...rest }: T): Unowned<T> => {
  void _omit;
  return rest;
};

const snapshot = (v: FoodSnapshot): FoodSnapshot => ({
  name: v.name,
  servingAmount: v.servingAmount,
  servingUnit: v.servingUnit,
  calories: v.calories,
  protein: v.protein,
  carbs: v.carbs,
  fat: v.fat,
});

export function buildBackup(user: User, foods: Food[], meals: Meal[], entries: DiaryEntry[]): Backup {
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: nowISO(),
    profile: {
      displayName: user.displayName,
      calorieGoal: user.calorieGoal,
      proteinGoal: user.proteinGoal,
      carbGoal: user.carbGoal,
      fatGoal: user.fatGoal,
      weight: user.weight,
      targetWeight: user.targetWeight,
    },
    foods: foods.map(strip),
    meals: meals.map((m) => ({ ...strip(m), items: m.items.map((i) => ({ ...i, food: snapshot(i.food) })) })),
    entries: entries.map((e) => ({ ...strip(e), food: snapshot(e.food) })),
  };
}

export function backupFileName(date = new Date()): string {
  const d = date.toISOString().slice(0, 10);
  return `plateful-backup-${d}.json`;
}

// ---------- Parsing & validation ----------
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isStr = (v: unknown): v is string => typeof v === "string" && v.length > 0;
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function validSnapshot(v: unknown): v is FoodSnapshot {
  return (
    isObj(v) &&
    isStr(v.name) &&
    isNum(v.servingAmount) &&
    v.servingAmount > 0 &&
    isStr(v.servingUnit) &&
    isNum(v.calories) &&
    isNum(v.protein) &&
    isNum(v.carbs) &&
    isNum(v.fat) &&
    v.calories >= 0 &&
    v.protein >= 0 &&
    v.carbs >= 0 &&
    v.fat >= 0
  );
}

export class BackupError extends Error {}

/** Parses file text into a clean backup, skipping any malformed records. */
export function parseBackup(text: string): Backup {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new BackupError("That file isn’t a Plateful backup.");
  }
  if (!isObj(raw) || raw.app !== BACKUP_APP || !Array.isArray(raw.foods) || !Array.isArray(raw.meals) || !Array.isArray(raw.entries)) {
    throw new BackupError("That file isn’t a Plateful backup.");
  }
  const now = nowISO();

  const foods: Unowned<Food>[] = raw.foods.filter((f): f is Record<string, unknown> => isObj(f) && isStr(f.id) && validSnapshot(f)).map((f) => ({
    id: f.id as string,
    ...snapshot(f as unknown as FoodSnapshot),
    caloriesManual: Boolean(f.caloriesManual),
    createdAt: isStr(f.createdAt) ? f.createdAt : now,
    updatedAt: isStr(f.updatedAt) ? f.updatedAt : now,
  }));

  const meals: Unowned<Meal>[] = raw.meals
    .filter((m): m is Record<string, unknown> => isObj(m) && isStr(m.id) && isStr(m.name) && Array.isArray(m.items))
    .map((m) => ({
      id: m.id as string,
      name: m.name as string,
      servings: isNum(m.servings) && Number.isInteger(m.servings) && m.servings >= 1 && m.servings <= 1000
        ? m.servings : 1,
      items: (m.items as unknown[])
        .filter((i): i is Record<string, unknown> => isObj(i) && validSnapshot(i.food) && isNum(i.quantity) && i.quantity > 0 && isStr(i.unit))
        .map((i) => ({
          id: isStr(i.id) ? i.id : createId("item"),
          foodId: isStr(i.foodId) ? i.foodId : null,
          food: snapshot(i.food as FoodSnapshot),
          quantity: i.quantity as number,
          unit: i.unit as string,
        })),
      createdAt: isStr(m.createdAt) ? m.createdAt : now,
      updatedAt: isStr(m.updatedAt) ? m.updatedAt : now,
    }));

  const entries: Unowned<DiaryEntry>[] = raw.entries
    .filter(
      (e): e is Record<string, unknown> =>
        isObj(e) &&
        isStr(e.id) &&
        typeof e.date === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(e.date) &&
        MEAL_TYPES.includes(e.mealType as (typeof MEAL_TYPES)[number]) &&
        validSnapshot(e.food) &&
        isNum(e.quantity) &&
        e.quantity > 0 &&
        isStr(e.unit),
    )
    .map((e) => {
      const food = snapshot(e.food as FoodSnapshot);
      return {
        id: e.id as string,
        date: e.date as string,
        mealType: e.mealType as DiaryEntry["mealType"],
        foodId: isStr(e.foodId) ? e.foodId : null,
        food,
        quantity: e.quantity as number,
        unit: e.unit as string,
        // Recalculated so the totals always match the food and amount.
        nutrition: scaleNutritionByQuantity(food, e.quantity as number, e.unit as string),
        mealGroup: isObj(e.mealGroup) && isStr(e.mealGroup.id) && isStr(e.mealGroup.name) &&
          isNum(e.mealGroup.servings) && e.mealGroup.servings > 0 && e.mealGroup.servings <= 1000
          ? { id: e.mealGroup.id, name: e.mealGroup.name, servings: e.mealGroup.servings,
              sourceMealId: isStr(e.mealGroup.sourceMealId) ? e.mealGroup.sourceMealId : null }
          : undefined,
        createdAt: isStr(e.createdAt) ? e.createdAt : now,
      };
    });

  const p = isObj(raw.profile) ? raw.profile : {};
  const goal = (v: unknown) => (isNum(v) && v >= 0 ? v : undefined);
  const body = (v: unknown) => (isNum(v) && v > 0 ? v : undefined);

  return {
    app: BACKUP_APP,
    version: isNum(raw.version) ? raw.version : BACKUP_VERSION,
    exportedAt: isStr(raw.exportedAt) ? raw.exportedAt : now,
    profile: {
      displayName: isStr(p.displayName) ? p.displayName : "",
      calorieGoal: goal(p.calorieGoal) ?? 2000,
      proteinGoal: goal(p.proteinGoal) ?? 150,
      carbGoal: goal(p.carbGoal) ?? 200,
      fatGoal: goal(p.fatGoal) ?? 65,
      weight: body(p.weight),
      targetWeight: body(p.targetWeight),
    },
    foods,
    meals,
    entries,
  };
}

export interface ImportRecords {
  foods: Food[];
  meals: Meal[];
  entries: DiaryEntry[];
}

/**
 * Stamps every record with the importing user's id.
 * By default ids are kept, so importing the same file twice doesn't duplicate
 * anything. `freshIds` gives everything new ids (and fixes the links between
 * them) for when the original ids are already taken by another account.
 */
export function prepareImport(backup: Backup, userId: ID, options: { freshIds?: boolean } = {}): ImportRecords {
  const map = new Map<ID, ID>();
  const remap = (id: ID, prefix: string) => {
    if (!options.freshIds) return id;
    if (!map.has(id)) map.set(id, createId(prefix));
    return map.get(id)!;
  };
  const remapRef = (id: ID | null) => (id && options.freshIds ? map.get(id) ?? null : id);

  const foods = backup.foods.map((f) => ({ ...f, id: remap(f.id, "food"), userId }));
  const meals = backup.meals.map((m) => ({
    ...m,
    id: remap(m.id, "meal"),
    userId,
    items: m.items.map((i): MealItem => ({ ...i, foodId: remapRef(i.foodId) })),
  }));
  const entries = backup.entries.map((e) => ({
    ...e,
    id: remap(e.id, "entry"),
    userId,
    foodId: remapRef(e.foodId),
    mealGroup: e.mealGroup
      ? { ...e.mealGroup, id: remap(e.mealGroup.id, "meal-log"), sourceMealId: remapRef(e.mealGroup.sourceMealId) }
      : undefined,
  }));
  return { foods, meals, entries };
}
