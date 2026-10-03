/**
 * The persistence contract. UI code only ever talks to this interface, so the
 * localStorage adapter can be swapped for an API-backed one (Postgres, Supabase,
 * etc.) without touching components.
 *
 * Every user-owned method takes the `userId` explicitly. A server adapter would
 * take it from the authenticated session instead and ignore what the client sends.
 */

import type { DiaryEntry, Food, ID, Meal, User } from "../types";

export type NewUserInput = Pick<User, "username" | "displayName"> & Partial<Pick<User, "calorieGoal" | "proteinGoal" | "carbGoal" | "fatGoal">>;
export type UserPatch = Partial<Omit<User, "id" | "createdAt">>;

export interface DataRepository {
  // Users & session (replaced by real auth later)
  listUsers(): Promise<User[]>;
  createUser(input: NewUserInput): Promise<User>;
  updateUser(userId: ID, patch: UserPatch): Promise<User>;
  deleteUser(userId: ID): Promise<void>;
  getCurrentUserId(): Promise<ID | null>;
  setCurrentUserId(userId: ID | null): Promise<void>;

  // Foods
  listFoods(userId: ID): Promise<Food[]>;
  saveFood(userId: ID, food: Food): Promise<Food>;
  deleteFood(userId: ID, foodId: ID): Promise<void>;

  // Meals
  listMeals(userId: ID): Promise<Meal[]>;
  saveMeal(userId: ID, meal: Meal): Promise<Meal>;
  deleteMeal(userId: ID, mealId: ID): Promise<void>;

  // Diary
  listEntries(userId: ID): Promise<DiaryEntry[]>;
  saveEntries(userId: ID, entries: DiaryEntry[]): Promise<DiaryEntry[]>;
  deleteEntry(userId: ID, entryId: ID): Promise<void>;
}

export class OwnershipError extends Error {
  constructor() {
    super("That record belongs to a different user.");
  }
}
