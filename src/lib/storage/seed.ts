/**
 * Demo data so the app looks complete on first launch.
 * Each demo user gets their own copy of the starter foods.
 */

import { addDays, todayISO } from "../date";
import { createId, nowISO } from "../id";
import { calculateCaloriesFromMacros, scaleNutritionByQuantity } from "../nutrition";
import { snapshotFood } from "../diary";
import type { Database, DiaryEntry, Food, FoodSnapshot, Meal, MealType, User } from "../types";

export const DB_VERSION = 1;

export const DEFAULT_GOALS = { calorieGoal: 2000, proteinGoal: 150, carbGoal: 200, fatGoal: 65 };

type FoodSeed = Pick<Food, "name" | "servingAmount" | "servingUnit" | "protein" | "carbs" | "fat"> & { calories?: number };

export const STARTER_FOODS: FoodSeed[] = [
  { name: "Chicken Breast", servingAmount: 100, servingUnit: "g", protein: 31, carbs: 0, fat: 3.6 },
  { name: "White Rice, cooked", servingAmount: 100, servingUnit: "g", protein: 2.7, carbs: 28, fat: 0.3 },
  { name: "Eggs", servingAmount: 1, servingUnit: "piece", protein: 6.3, carbs: 0.4, fat: 4.8 },
  { name: "Greek Yogurt, plain nonfat", servingAmount: 170, servingUnit: "g", protein: 17, carbs: 6, fat: 0.7 },
  { name: "Banana", servingAmount: 1, servingUnit: "piece", protein: 1.3, carbs: 27, fat: 0.4, calories: 105 },
  { name: "Peanut Butter", servingAmount: 2, servingUnit: "tbsp", protein: 7, carbs: 7, fat: 16, calories: 190 },
  { name: "Rolled Oats", servingAmount: 40, servingUnit: "g", protein: 5, carbs: 27, fat: 2.8 },
  { name: "Olive Oil", servingAmount: 1, servingUnit: "tbsp", protein: 0, carbs: 0, fat: 14 },
  { name: "Protein Bar", servingAmount: 1, servingUnit: "bar", protein: 20, carbs: 22, fat: 7 },
  { name: "Broccoli", servingAmount: 1, servingUnit: "cup", protein: 2.5, carbs: 6, fat: 0.3 },
];

function makeFood(userId: string, seed: FoodSeed, createdAt: string): Food {
  const manual = seed.calories !== undefined;
  return {
    id: createId("food"),
    userId,
    name: seed.name,
    servingAmount: seed.servingAmount,
    servingUnit: seed.servingUnit,
    protein: seed.protein,
    carbs: seed.carbs,
    fat: seed.fat,
    calories: manual ? seed.calories! : calculateCaloriesFromMacros(seed),
    caloriesManual: manual,
    createdAt,
    updatedAt: createdAt,
  };
}

const snapshotOf = (food: Food): FoodSnapshot => snapshotFood(food);

/** A few everyday foods so a brand-new account isn't empty. */
export function buildStarterFoods(userId: string): Food[] {
  const now = nowISO();
  return STARTER_FOODS.map((f) => makeFood(userId, f, now));
}

function makeUser(username: string, goals: Pick<User, "calorieGoal" | "proteinGoal" | "carbGoal" | "fatGoal">, extra: Partial<User> = {}): User {
  return { id: createId("user"), username, displayName: username, createdAt: nowISO(), ...goals, ...extra };
}

export function buildSeedDatabase(): Database {
  const allison = makeUser("Allison", { calorieGoal: 2000, proteinGoal: 150, carbGoal: 200, fatGoal: 65 }, { weight: 150, targetWeight: 142 });
  const jordan = makeUser("Jordan", { calorieGoal: 2400, proteinGoal: 180, carbGoal: 250, fatGoal: 80 });

  const created = new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString();
  const allisonFoods = STARTER_FOODS.map((f) => makeFood(allison.id, f, created));
  const jordanFoods = STARTER_FOODS.slice(0, 6).map((f) => makeFood(jordan.id, f, created));

  const byName = (name: string) => allisonFoods.find((f) => f.name.startsWith(name))!;

  const item = (name: string, quantity: number, unit?: string) => {
    const food = byName(name);
    return { id: createId("item"), foodId: food.id, food: snapshotOf(food), quantity, unit: unit ?? food.servingUnit };
  };

  const meals: Meal[] = [
    {
      id: createId("meal"),
      userId: allison.id,
      name: "Chicken Rice Bowl",
      items: [item("Chicken Breast", 150), item("White Rice", 200), item("Broccoli", 1), item("Olive Oil", 1, "tsp")],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: createId("meal"),
      userId: allison.id,
      name: "Yogurt Parfait",
      items: [item("Greek Yogurt", 170), item("Banana", 1), item("Peanut Butter", 1, "tbsp")],
      createdAt: created,
      updatedAt: created,
    },
  ];

  const today = todayISO();
  let tick = 0;
  const entry = (date: string, mealType: MealType, name: string, quantity: number, unit?: string): DiaryEntry => {
    const food = byName(name);
    const u = unit ?? food.servingUnit;
    tick += 1;
    return {
      id: createId("entry"),
      userId: allison.id,
      date,
      mealType,
      foodId: food.id,
      food: snapshotOf(food),
      quantity,
      unit: u,
      nutrition: scaleNutritionByQuantity(food, quantity, u),
      createdAt: new Date(Date.now() - 100000 + tick * 1000).toISOString(),
    };
  };

  const yesterday = addDays(today, -1);
  const entries: DiaryEntry[] = [
    entry(today, "breakfast", "Rolled Oats", 40),
    entry(today, "breakfast", "Greek Yogurt", 170),
    entry(today, "breakfast", "Banana", 1),
    entry(today, "lunch", "Chicken Breast", 150),
    entry(today, "lunch", "White Rice", 200),
    entry(today, "lunch", "Broccoli", 1),
    entry(today, "snacks", "Protein Bar", 1),
    entry(yesterday, "breakfast", "Eggs", 3),
    entry(yesterday, "breakfast", "Rolled Oats", 40),
    entry(yesterday, "lunch", "Chicken Breast", 180),
    entry(yesterday, "lunch", "White Rice", 150),
    entry(yesterday, "dinner", "Chicken Breast", 120),
    entry(yesterday, "dinner", "Broccoli", 2),
    entry(yesterday, "dinner", "Olive Oil", 1),
    entry(yesterday, "snacks", "Peanut Butter", 2),
    entry(yesterday, "snacks", "Banana", 1),
  ];

  return {
    version: DB_VERSION,
    users: [allison, jordan],
    foods: [...allisonFoods, ...jordanFoods],
    meals,
    entries,
    macroQuizResults: [],
  };
}
