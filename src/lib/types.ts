/**
 * Core domain types for Plateful.
 *
 * Every user-owned record carries a `userId`. When real authentication is
 * added, the authenticated session simply supplies that id; nothing else
 * in the data model needs to change.
 */

import type { MacroPlan, QuizAnswers } from "./macroCalculator";

export type ID = string;

/** ISO calendar date in the user's local time, e.g. "2026-10-03". */
export type ISODate = string;

export const MEAL_TYPES = ["breakfast", "lunch", "dinner", "snacks"] as const;
export type MealType = (typeof MEAL_TYPES)[number];

/** The four numbers every food, entry and total is described by. */
export interface Nutrition {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface MacroGoals {
  calorieGoal: number;
  proteinGoal: number;
  carbGoal: number;
  fatGoal: number;
}

export interface User extends MacroGoals {
  id: ID;
  /** Unique handle used on the sign-in screen. */
  username: string;
  displayName: string;
  /** Optional body stats; units are whatever the user prefers (lb by default). */
  weight?: number;
  targetWeight?: number;
  createdAt: string;
}

/** A serving definition: "100 g", "2 tbsp", "1 bar". */
export interface FoodServing {
  servingAmount: number;
  servingUnit: string;
}

export interface Food extends FoodServing, Nutrition {
  id: ID;
  userId: ID;
  name: string;
  /** True when the user typed calories instead of letting us compute them. */
  caloriesManual: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * A frozen copy of a food's definition. Diary entries and meal items keep one
 * so editing or deleting a saved food never rewrites history.
 */
export type FoodSnapshot = Pick<
  Food,
  | "name"
  | "servingAmount"
  | "servingUnit"
  | "calories"
  | "protein"
  | "carbs"
  | "fat"
>;

export interface MealItem {
  id: ID;
  foodId: ID | null;
  food: FoodSnapshot;
  quantity: number;
  unit: string;
}

export interface Meal {
  id: ID;
  userId: ID;
  name: string;
  items: MealItem[];
  /** Total portions the full set of ingredients makes; older saved meals default to 1. */
  servings?: number;
  createdAt: string;
  updatedAt: string;
}

/** Saved-meal identity captured at logging time, independent of future edits to the recipe. */
export interface LoggedMealGroup {
  id: ID;
  name: string;
  servings: number;
  sourceMealId: ID | null;
}

export interface DiaryEntry {
  id: ID;
  userId: ID;
  date: ISODate;
  mealType: MealType;
  foodId: ID | null;
  food: FoodSnapshot;
  quantity: number;
  unit: string;
  /** Scaled nutrition for this quantity (stored so history is cheap to read). */
  nutrition: Nutrition;
  /** Present only for ingredients logged together from a saved meal. */
  mealGroup?: LoggedMealGroup;
  createdAt: string;
}

/** A derived view of one day; not stored directly. */
export interface DiaryDay {
  userId: ID;
  date: ISODate;
  entries: Record<MealType, DiaryEntry[]>;
  totals: Nutrition;
}

/** The most recent calculated quiz recommendation for one user. */
export interface MacroQuizRecord {
  userId: ID;
  answers: QuizAnswers;
  result: MacroPlan;
  calculatedAt: string;
  appliedAt: string | null;
}

/** Shape of everything the persistence layer holds. */
export interface Database {
  version: number;
  users: User[];
  foods: Food[];
  meals: Meal[];
  entries: DiaryEntry[];
  /** Added without changing the existing localStorage database key or version. */
  macroQuizResults: MacroQuizRecord[];
}

export interface Session {
  currentUserId: ID | null;
}
