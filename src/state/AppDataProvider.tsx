"use client";

/**
 * AppDataProvider owns the signed-in user and that user's records.
 *
 * It only ever loads data for `currentUser.id`, and every mutation passes that
 * id to the repository, which double-checks ownership. Components get scoped
 * data and simple actions; they never touch storage directly.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { todayISO } from "@/lib/date";
import { buildEntry, copyEntries, expandMealToEntries, recentFoodIds, snapshotFood, updateEntry as applyEntryPatch } from "@/lib/diary";
import { createId, nowISO } from "@/lib/id";
import { calculateCaloriesFromMacros } from "@/lib/nutrition";
import { getRepository } from "@/lib/storage";
import type { UserPatch } from "@/lib/storage/repository";
import type { DiaryEntry, Food, ID, ISODate, Meal, MealItem, MealType, User } from "@/lib/types";

export interface FoodInput {
  name: string;
  servingAmount: number;
  servingUnit: string;
  protein: number;
  carbs: number;
  fat: number;
  /** null → calculate from macros */
  calories: number | null;
}

export interface MealInput {
  name: string;
  items: Array<Pick<MealItem, "foodId" | "food" | "quantity" | "unit">>;
}

type Status = "loading" | "signed-out" | "ready";

interface AppData {
  status: Status;
  users: User[];
  user: User | null;
  foods: Food[];
  foodsById: Map<ID, Food>;
  meals: Meal[];
  entries: DiaryEntry[];
  recentFoods: Food[];

  diaryDate: ISODate;
  setDiaryDate: (date: ISODate) => void;
  entriesForDate: (date: ISODate) => DiaryEntry[];

  signIn: (userId: ID) => Promise<void>;
  createProfile: (name: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (patch: UserPatch) => Promise<void>;
  deleteProfile: () => Promise<void>;

  saveFood: (input: FoodInput, existingId?: ID) => Promise<Food>;
  deleteFood: (foodId: ID) => Promise<void>;

  saveMeal: (input: MealInput, existingId?: ID) => Promise<Meal>;
  duplicateMeal: (mealId: ID) => Promise<Meal | undefined>;
  deleteMeal: (mealId: ID) => Promise<void>;

  logFood: (args: { food: Food; quantity: number; unit: string; date: ISODate; mealType: MealType }) => Promise<DiaryEntry>;
  logMeal: (args: { meal: Meal; date: ISODate; mealType: MealType }) => Promise<DiaryEntry[]>;
  editEntry: (entryId: ID, patch: Partial<Pick<DiaryEntry, "quantity" | "unit" | "mealType">>) => Promise<void>;
  removeEntry: (entryId: ID) => Promise<void>;
  restoreEntries: (entries: DiaryEntry[]) => Promise<void>;
  copyToDate: (entries: DiaryEntry[], toDate: ISODate) => Promise<number>;
}

const AppDataContext = createContext<AppData | null>(null);

export function AppDataProvider({ children }: { children: ReactNode }) {
  const repo = useMemo(() => getRepository(), []);
  const [status, setStatus] = useState<Status>("loading");
  const [users, setUsers] = useState<User[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [foods, setFoods] = useState<Food[]>([]);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [diaryDate, setDiaryDate] = useState<ISODate>(() => todayISO());

  const loadUser = useCallback(
    async (u: User | null) => {
      if (!u) {
        setUser(null);
        setFoods([]);
        setMeals([]);
        setEntries([]);
        setStatus("signed-out");
        return;
      }
      const [f, m, e] = await Promise.all([repo.listFoods(u.id), repo.listMeals(u.id), repo.listEntries(u.id)]);
      setUser(u);
      setFoods(f);
      setMeals(m);
      setEntries(e);
      setDiaryDate(todayISO());
      setStatus("ready");
    },
    [repo],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const all = await repo.listUsers();
      const id = await repo.getCurrentUserId();
      if (cancelled) return;
      setUsers(all);
      await loadUser(all.find((u) => u.id === id) ?? null);
    })();
    return () => {
      cancelled = true;
    };
  }, [repo, loadUser]);

  const requireUser = useCallback(() => {
    if (!user) throw new Error("No one is signed in.");
    return user;
  }, [user]);

  // ---------- Session ----------
  const signIn = useCallback(
    async (userId: ID) => {
      await repo.setCurrentUserId(userId);
      await loadUser(users.find((u) => u.id === userId) ?? null);
    },
    [repo, users, loadUser],
  );

  const createProfile = useCallback(
    async (name: string) => {
      const u = await repo.createUser({ username: name, displayName: name });
      setUsers(await repo.listUsers());
      await repo.setCurrentUserId(u.id);
      await loadUser(u);
    },
    [repo, loadUser],
  );

  const signOut = useCallback(async () => {
    await repo.setCurrentUserId(null);
    await loadUser(null);
  }, [repo, loadUser]);

  const updateProfile = useCallback(
    async (patch: UserPatch) => {
      const u = requireUser();
      const next = await repo.updateUser(u.id, patch);
      setUser(next);
      setUsers((list) => list.map((x) => (x.id === next.id ? next : x)));
    },
    [repo, requireUser],
  );

  const deleteProfile = useCallback(async () => {
    const u = requireUser();
    await repo.deleteUser(u.id);
    await repo.setCurrentUserId(null);
    setUsers(await repo.listUsers());
    await loadUser(null);
  }, [repo, requireUser, loadUser]);

  // ---------- Foods ----------
  const saveFood = useCallback(
    async (input: FoodInput, existingId?: ID) => {
      const u = requireUser();
      const existing = existingId ? foods.find((f) => f.id === existingId) : undefined;
      const now = nowISO();
      const food: Food = {
        id: existing?.id ?? createId("food"),
        userId: u.id,
        name: input.name.trim(),
        servingAmount: input.servingAmount,
        servingUnit: input.servingUnit,
        protein: input.protein,
        carbs: input.carbs,
        fat: input.fat,
        calories: input.calories ?? calculateCaloriesFromMacros(input),
        caloriesManual: input.calories !== null,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };
      await repo.saveFood(u.id, food);
      setFoods((list) => (existing ? list.map((f) => (f.id === food.id ? food : f)) : [...list, food]));
      return food;
    },
    [repo, requireUser, foods],
  );

  const deleteFood = useCallback(
    async (foodId: ID) => {
      const u = requireUser();
      await repo.deleteFood(u.id, foodId);
      setFoods((list) => list.filter((f) => f.id !== foodId));
    },
    [repo, requireUser],
  );

  // ---------- Meals ----------
  const saveMeal = useCallback(
    async (input: MealInput, existingId?: ID) => {
      const u = requireUser();
      const existing = existingId ? meals.find((m) => m.id === existingId) : undefined;
      const now = nowISO();
      const meal: Meal = {
        id: existing?.id ?? createId("meal"),
        userId: u.id,
        name: input.name.trim(),
        items: input.items.map((i) => ({ ...i, id: createId("item") })),
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };
      await repo.saveMeal(u.id, meal);
      setMeals((list) => (existing ? list.map((m) => (m.id === meal.id ? meal : m)) : [...list, meal]));
      return meal;
    },
    [repo, requireUser, meals],
  );

  const duplicateMeal = useCallback(
    async (mealId: ID) => {
      const original = meals.find((m) => m.id === mealId);
      if (!original) return undefined;
      return saveMeal({ name: `${original.name} (copy)`, items: original.items });
    },
    [meals, saveMeal],
  );

  const deleteMeal = useCallback(
    async (mealId: ID) => {
      const u = requireUser();
      await repo.deleteMeal(u.id, mealId);
      setMeals((list) => list.filter((m) => m.id !== mealId));
    },
    [repo, requireUser],
  );

  // ---------- Diary ----------
  const persistEntries = useCallback(
    async (next: DiaryEntry[]) => {
      const u = requireUser();
      await repo.saveEntries(u.id, next);
      setEntries((list) => {
        const ids = new Set(next.map((e) => e.id));
        return [...list.filter((e) => !ids.has(e.id)), ...next];
      });
    },
    [repo, requireUser],
  );

  const logFood: AppData["logFood"] = useCallback(
    async ({ food, quantity, unit, date, mealType }) => {
      const u = requireUser();
      const entry = buildEntry({ userId: u.id, date, mealType, foodId: food.id, food: snapshotFood(food), quantity, unit });
      await persistEntries([entry]);
      return entry;
    },
    [requireUser, persistEntries],
  );

  const foodsById = useMemo(() => new Map(foods.map((f) => [f.id, f])), [foods]);

  const logMeal: AppData["logMeal"] = useCallback(
    async ({ meal, date, mealType }) => {
      const u = requireUser();
      const created = expandMealToEntries(meal, foodsById, { userId: u.id, date, mealType });
      await persistEntries(created);
      return created;
    },
    [requireUser, foodsById, persistEntries],
  );

  const editEntry: AppData["editEntry"] = useCallback(
    async (entryId, patch) => {
      const current = entries.find((e) => e.id === entryId);
      if (!current) return;
      await persistEntries([applyEntryPatch(current, patch)]);
    },
    [entries, persistEntries],
  );

  const removeEntry = useCallback(
    async (entryId: ID) => {
      const u = requireUser();
      await repo.deleteEntry(u.id, entryId);
      setEntries((list) => list.filter((e) => e.id !== entryId));
    },
    [repo, requireUser],
  );

  const restoreEntries = useCallback(async (list: DiaryEntry[]) => persistEntries(list), [persistEntries]);

  const copyToDate = useCallback(
    async (list: DiaryEntry[], toDate: ISODate) => {
      const copies = copyEntries(list, toDate);
      await persistEntries(copies);
      return copies.length;
    },
    [persistEntries],
  );

  const entriesForDate = useCallback((date: ISODate) => entries.filter((e) => e.date === date), [entries]);

  const recentFoods = useMemo(
    () => recentFoodIds(entries).map((id) => foodsById.get(id)).filter((f): f is Food => Boolean(f)),
    [entries, foodsById],
  );

  const value: AppData = {
    status,
    users,
    user,
    foods,
    foodsById,
    meals,
    entries,
    recentFoods,
    diaryDate,
    setDiaryDate,
    entriesForDate,
    signIn,
    createProfile,
    signOut,
    updateProfile,
    deleteProfile,
    saveFood,
    deleteFood,
    saveMeal,
    duplicateMeal,
    deleteMeal,
    logFood,
    logMeal,
    editEntry,
    removeEntry,
    restoreEntries,
    copyToDate,
  };

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppData {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error("useAppData must be used inside AppDataProvider");
  return ctx;
}

/** Convenience for screens that render only when signed in. */
export function useCurrentUser(): User {
  const { user } = useAppData();
  if (!user) throw new Error("useCurrentUser called while signed out");
  return user;
}
