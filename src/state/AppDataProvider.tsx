"use client";

/**
 * AppDataProvider owns the signed-in user and that user's records.
 *
 * It only ever loads data for `user.id`, and every mutation passes that id to
 * the backend, which also checks ownership (and in cloud mode, the database
 * enforces it). Components get scoped data and simple actions; they never
 * touch storage directly.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { prepareImport, type Backup } from "@/lib/backup";
import { todayISO } from "@/lib/date";
import { buildEntry, copyEntries, expandMealToEntries, recentFoodIds, resizeLoggedMeal, snapshotFood, updateEntry as applyEntryPatch } from "@/lib/diary";
import { createId, nowISO } from "@/lib/id";
import { calculateCaloriesFromMacros } from "@/lib/nutrition";
import type { MacroPlan, QuizAnswers } from "@/lib/macroCalculator";
import { isCatalogId } from "@/lib/foodCatalog";
import { getBackend, isCloudEnabled } from "@/lib/storage";
import type { SignUpResult, UserPatch } from "@/lib/storage/repository";
import type { DiaryEntry, Food, ID, ISODate, MacroQuizRecord, Meal, MealItem, MealType, User } from "@/lib/types";
import { reportError } from "./errors";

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
  servings: number;
  items: Array<Pick<MealItem, "foodId" | "food" | "quantity" | "unit">>;
}

export interface ImportCounts {
  foods: number;
  meals: number;
  entries: number;
}

type Status = "loading" | "signed-out" | "ready" | "recovery" | "error";

interface AppData {
  status: Status;
  loadError: string | null;
  retryLoad: () => void;
  /** "local" = profiles on this device, "cloud" = email/password accounts. */
  mode: "local" | "cloud";

  user: User | null;
  foods: Food[];
  foodsById: Map<ID, Food>;
  meals: Meal[];
  entries: DiaryEntry[];
  recentFoods: Food[];
  macroQuiz: MacroQuizRecord | null;
  saveMacroQuizResult: (answers: QuizAnswers, result: MacroPlan) => Promise<MacroQuizRecord>;
  markMacroQuizApplied: () => Promise<void>;

  diaryDate: ISODate;
  setDiaryDate: (date: ISODate) => void;
  entriesForDate: (date: ISODate) => DiaryEntry[];

  // Local mode
  profiles: User[];
  selectProfile: (userId: ID) => Promise<void>;
  createProfile: (name: string) => Promise<void>;
  // Cloud mode
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<SignUpResult>;
  sendPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  // Both
  signOut: () => Promise<void>;
  updateProfile: (patch: UserPatch) => Promise<void>;
  deleteAccount: () => Promise<void>;

  saveFood: (input: FoodInput, existingId?: ID) => Promise<Food>;
  /** Library foods get copied into My Foods (reusing a match) before they're logged. */
  ensureSavedFood: (food: Food) => Promise<Food>;
  deleteFood: (foodId: ID) => Promise<void>;

  saveMeal: (input: MealInput, existingId?: ID) => Promise<Meal>;
  duplicateMeal: (mealId: ID) => Promise<Meal | undefined>;
  deleteMeal: (mealId: ID) => Promise<void>;

  logFood: (args: { food: Food; quantity: number; unit: string; date: ISODate; mealType: MealType }) => Promise<DiaryEntry>;
  logMeal: (args: { meal: Meal; date: ISODate; mealType: MealType; servingsToLog?: number }) => Promise<DiaryEntry[]>;
  editEntry: (entryId: ID, patch: Partial<Pick<DiaryEntry, "quantity" | "unit" | "mealType">>) => Promise<void>;
  removeEntry: (entryId: ID) => Promise<void>;
  removeEntries: (entryIds: ID[]) => Promise<void>;
  updateLoggedMeal: (groupId: ID, servings: number, mealType: MealType) => Promise<void>;
  removeLoggedMeal: (groupId: ID) => Promise<DiaryEntry[]>;
  restoreEntries: (entries: DiaryEntry[]) => Promise<void>;
  copyToDate: (entries: DiaryEntry[], toDate: ISODate) => Promise<number>;

  importBackup: (backup: Backup, options: { applyGoals: boolean }) => Promise<ImportCounts>;
}

const AppDataContext = createContext<AppData | null>(null);

/** Runs a mutation; failures show a friendly message, then re-throw so the caller stops. */
async function withReport<R>(fn: () => Promise<R>): Promise<R> {
  try {
    return await fn();
  } catch (err) {
    reportError(err);
    throw err;
  }
}

export function AppDataProvider({ children }: { children: ReactNode }) {
  // getBackend() is lazy and cached; it's only called from effects and handlers,
  // so it's created in the browser, never during server prerendering.
  const backend = getBackend;

  const [status, setStatus] = useState<Status>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [profiles, setProfiles] = useState<User[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [foods, setFoods] = useState<Food[]>([]);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [macroQuiz, setMacroQuiz] = useState<MacroQuizRecord | null>(null);
  const [diaryDate, setDiaryDate] = useState<ISODate>(() => todayISO());
  const userIdRef = useRef<ID | null>(null);

  const clear = useCallback(() => {
    userIdRef.current = null;
    setUser(null);
    setFoods([]);
    setMeals([]);
    setEntries([]);
    setMacroQuiz(null);
  }, []);

  const refreshProfiles = useCallback(async () => {
    const { auth } = backend();
    if (auth.mode === "local") setProfiles(await auth.listProfiles());
  }, [backend]);

  /** Loads everything for a user (or shows sign-in when null). */
  const loadUser = useCallback(
    async (u: User | null) => {
      if (!u) {
        // Fetch first, then switch screens in one go so nothing renders half signed-out.
        await refreshProfiles();
        clear();
        setStatus("signed-out");
        return;
      }
      const { data } = backend();
      const [f, m, e, q] = await Promise.all([
        data.listFoods(u.id),
        data.listMeals(u.id),
        data.listEntries(u.id),
        data.getMacroQuizResult(u.id),
      ]);
      userIdRef.current = u.id;
      setUser(u);
      setFoods(f);
      setMeals(m);
      setEntries(e);
      setMacroQuiz(q);
      setDiaryDate(todayISO());
      setStatus("ready");
    },
    [backend, clear, refreshProfiles],
  );

  const boot = useCallback(async () => {
    setStatus("loading");
    setLoadError(null);
    try {
      const { auth } = backend();
      if (auth.mode === "cloud" && auth.openedFromRecoveryLink()) {
        // Wait for Supabase to finish reading the link, then ask for a new password.
        await auth.getCurrentUser();
        setStatus("recovery");
        return;
      }
      await loadUser(await auth.getCurrentUser());
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Couldn’t load your data.");
      setStatus("error");
    }
  }, [backend, loadUser]);

  useEffect(() => {
    // Initial load from storage on mount; the state updates are the point.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void boot();
    const { auth } = backend();
    if (auth.mode !== "cloud") return;
    return auth.onAuthEvent(async (event) => {
      if (event === "password-recovery") {
        setStatus("recovery");
      } else if (event === "signed-out") {
        await loadUser(null);
      } else if (event === "signed-in" && !userIdRef.current) {
        // e.g. confirmed email in another tab; ignore routine session refreshes.
        try {
          await loadUser(await auth.getCurrentUser());
        } catch {
          /* the next boot will retry */
        }
      }
    });
  }, [backend, boot, loadUser]);

  const requireUser = useCallback(() => {
    if (!user) throw new Error("No one is signed in.");
    return user;
  }, [user]);

  // ---------- Session: local ----------
  const selectProfile = useCallback(
    async (userId: ID) => {
      const { auth } = backend();
      if (auth.mode !== "local") return;
      await loadUser(await auth.selectProfile(userId));
    },
    [backend, loadUser],
  );

  const createProfile = useCallback(
    async (name: string) => {
      const { auth } = backend();
      if (auth.mode !== "local") return;
      const u = await auth.createProfile(name);
      await refreshProfiles();
      await loadUser(u);
    },
    [backend, loadUser, refreshProfiles],
  );

  // ---------- Session: cloud ----------
  const cloud = useCallback(() => {
    const { auth } = backend();
    if (auth.mode !== "cloud") throw new Error("Cloud accounts aren’t set up.");
    return auth;
  }, [backend]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      await loadUser(await cloud().signIn(email, password));
    },
    [cloud, loadUser],
  );

  const signUp = useCallback(
    async (email: string, password: string, displayName: string) => {
      const result = await cloud().signUp(email, password, displayName);
      if (result === "signed-in") await loadUser(await cloud().getCurrentUser());
      return result;
    },
    [cloud, loadUser],
  );

  const sendPasswordReset = useCallback((email: string) => cloud().sendPasswordReset(email), [cloud]);

  const updatePassword = useCallback(
    async (password: string) => {
      await cloud().updatePassword(password);
      await loadUser(await cloud().getCurrentUser());
    },
    [cloud, loadUser],
  );

  // ---------- Session: both ----------
  const signOut = useCallback(async () => {
    await backend().auth.signOut();
    await loadUser(null);
  }, [backend, loadUser]);

  const updateProfile = useCallback(
    (patch: UserPatch) =>
      withReport(async () => {
        const u = requireUser();
        const next = await backend().data.updateUser(u.id, patch);
        setUser(next);
        setProfiles((list) => list.map((x) => (x.id === next.id ? next : x)));
      }),
    [backend, requireUser],
  );

  const deleteAccount = useCallback(
    () =>
      withReport(async () => {
        const u = requireUser();
        await backend().auth.deleteAccount(u.id);
        await loadUser(null);
      }),
    [backend, requireUser, loadUser],
  );

  // ---------- Latest macro quiz result ----------
  const saveMacroQuizResult = useCallback(
    (answers: QuizAnswers, result: MacroPlan) =>
      withReport(async () => {
        const u = requireUser();
        const record: MacroQuizRecord = {
          userId: u.id,
          answers,
          result,
          calculatedAt: nowISO(),
          appliedAt: null,
        };
        const saved = await backend().data.saveMacroQuizResult(u.id, record);
        setMacroQuiz(saved);
        return saved;
      }),
    [backend, requireUser],
  );

  const markMacroQuizApplied = useCallback(
    () =>
      withReport(async () => {
        const u = requireUser();
        const appliedAt = nowISO();
        await backend().data.markMacroQuizApplied(u.id, appliedAt);
        setMacroQuiz((record) =>
          record?.userId === u.id ? { ...record, appliedAt } : record,
        );
      }),
    [backend, requireUser],
  );

  // ---------- Foods ----------
  const saveFood = useCallback(
    (input: FoodInput, existingId?: ID) =>
      withReport(async () => {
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
        await backend().data.saveFoods(u.id, [food]);
        setFoods((list) => (existing ? list.map((f) => (f.id === food.id ? food : f)) : [...list, food]));
        return food;
      }),
    [backend, requireUser, foods],
  );

  const ensureSavedFood = useCallback(
    async (food: Food) => {
      if (!isCatalogId(food.id)) return food;
      const match = foods.find(
        (f) => f.name.toLowerCase() === food.name.toLowerCase() && f.servingAmount === food.servingAmount && f.servingUnit === food.servingUnit,
      );
      if (match) return match;
      const { name, servingAmount, servingUnit, protein, carbs, fat, calories } = food;
      return saveFood({ name, servingAmount, servingUnit, protein, carbs, fat, calories });
    },
    [foods, saveFood],
  );

  const deleteFood = useCallback(
    (foodId: ID) =>
      withReport(async () => {
        const u = requireUser();
        await backend().data.deleteFood(u.id, foodId);
        setFoods((list) => list.filter((f) => f.id !== foodId));
      }),
    [backend, requireUser],
  );

  // ---------- Meals ----------
  const saveMeal = useCallback(
    (input: MealInput, existingId?: ID) =>
      withReport(async () => {
        const u = requireUser();
        const existing = existingId ? meals.find((m) => m.id === existingId) : undefined;
        if (!Number.isInteger(input.servings) || input.servings < 1 || input.servings > 1000) {
          throw new Error("Enter a serving count from 1 to 1000.");
        }
        const now = nowISO();
        const meal: Meal = {
          id: existing?.id ?? createId("meal"),
          userId: u.id,
          name: input.name.trim(),
          servings: input.servings,
          items: input.items.map((i) => ({ ...i, id: createId("item") })),
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        };
        await backend().data.saveMeals(u.id, [meal]);
        setMeals((list) => (existing ? list.map((m) => (m.id === meal.id ? meal : m)) : [...list, meal]));
        return meal;
      }),
    [backend, requireUser, meals],
  );

  const duplicateMeal = useCallback(
    async (mealId: ID) => {
      const original = meals.find((m) => m.id === mealId);
      if (!original) return undefined;
      return saveMeal({ name: `${original.name} (copy)`, items: original.items, servings: original.servings ?? 1 });
    },
    [meals, saveMeal],
  );

  const deleteMeal = useCallback(
    (mealId: ID) =>
      withReport(async () => {
        const u = requireUser();
        await backend().data.deleteMeal(u.id, mealId);
        setMeals((list) => list.filter((m) => m.id !== mealId));
      }),
    [backend, requireUser],
  );

  // ---------- Diary ----------
  const persistEntries = useCallback(
    (next: DiaryEntry[]) =>
      withReport(async () => {
        const u = requireUser();
        await backend().data.saveEntries(u.id, next);
        setEntries((list) => {
          const ids = new Set(next.map((e) => e.id));
          return [...list.filter((e) => !ids.has(e.id)), ...next];
        });
      }),
    [backend, requireUser],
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
    async ({ meal, date, mealType, servingsToLog = 1 }) => {
      const u = requireUser();
      const created = expandMealToEntries(meal, foodsById, { userId: u.id, date, mealType }, servingsToLog);
      await persistEntries(created);
      return created;
    },
    [requireUser, foodsById, persistEntries],
  );

  const editEntry: AppData["editEntry"] = useCallback(
    async (entryId, patch) => {
      const current = entries.find((e) => e.id === entryId);
      if (!current) return;
      const changed = applyEntryPatch(current, patch);
      // Moving one ingredient to a different section detaches it from the original meal group.
      if (patch.mealType && patch.mealType !== current.mealType) changed.mealGroup = undefined;
      await persistEntries([changed]);
    },
    [entries, persistEntries],
  );

  const removeEntry = useCallback(
    (entryId: ID) =>
      withReport(async () => {
        const u = requireUser();
        await backend().data.deleteEntry(u.id, entryId);
        setEntries((list) => list.filter((e) => e.id !== entryId));
      }),
    [backend, requireUser],
  );

  const removeEntries = useCallback(
    (entryIds: ID[]) =>
      withReport(async () => {
        if (!entryIds.length) return;
        const u = requireUser();
        await backend().data.deleteEntries(u.id, entryIds);
        const removed = new Set(entryIds);
        setEntries((list) => list.filter((entry) => !removed.has(entry.id)));
      }),
    [backend, requireUser],
  );

  const updateLoggedMeal = useCallback(
    (groupId: ID, servings: number, mealType: MealType) =>
      withReport(async () => {
        const groupEntries = entries.filter((entry) => entry.mealGroup?.id === groupId);
        if (!groupEntries.length) throw new Error("Logged meal not found.");
        await persistEntries(resizeLoggedMeal(groupEntries, servings, mealType));
      }),
    [entries, persistEntries],
  );

  const removeLoggedMeal = useCallback(
    async (groupId: ID) => {
      const original = entries.filter((entry) => entry.mealGroup?.id === groupId);
      if (!original.length) return [];
      await removeEntries(original.map((entry) => entry.id));
      return original;
    },
    [entries, removeEntries],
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

  // ---------- Import ----------
  const importBackup = useCallback(
    (backup: Backup, options: { applyGoals: boolean }) =>
      withReport(async () => {
        const u = requireUser();
        const { data } = backend();
        const save = async (freshIds: boolean) => {
          const records = prepareImport(backup, u.id, { freshIds });
          await data.saveFoods(u.id, records.foods);
          await data.saveMeals(u.id, records.meals);
          await data.saveEntries(u.id, records.entries);
        };
        try {
          // Keeping ids means importing the same file twice won't duplicate anything.
          await save(false);
        } catch {
          // Ids already used by another account: import as brand-new copies instead.
          await save(true);
        }
        if (options.applyGoals) {
          const { calorieGoal, proteinGoal, carbGoal, fatGoal, weight, targetWeight } = backup.profile;
          const next = await data.updateUser(u.id, { calorieGoal, proteinGoal, carbGoal, fatGoal, weight, targetWeight });
          setUser(next);
        }
        // Reload so the screen shows exactly what's stored.
        const [f, m, e] = await Promise.all([data.listFoods(u.id), data.listMeals(u.id), data.listEntries(u.id)]);
        setFoods(f);
        setMeals(m);
        setEntries(e);
        return { foods: backup.foods.length, meals: backup.meals.length, entries: backup.entries.length };
      }),
    [backend, requireUser],
  );

  const entriesForDate = useCallback((date: ISODate) => entries.filter((e) => e.date === date), [entries]);

  const recentFoods = useMemo(
    () => recentFoodIds(entries).map((id) => foodsById.get(id)).filter((f): f is Food => Boolean(f)),
    [entries, foodsById],
  );

  const value: AppData = {
    status,
    loadError,
    retryLoad: () => void boot(),
    mode: isCloudEnabled ? "cloud" : "local",
    user,
    foods,
    foodsById,
    meals,
    entries,
    recentFoods,
    macroQuiz,
    saveMacroQuizResult,
    markMacroQuizApplied,
    diaryDate,
    setDiaryDate,
    entriesForDate,
    profiles,
    selectProfile,
    createProfile,
    signIn,
    signUp,
    sendPasswordReset,
    updatePassword,
    signOut,
    updateProfile,
    deleteAccount,
    saveFood,
    ensureSavedFood,
    deleteFood,
    saveMeal,
    duplicateMeal,
    deleteMeal,
    logFood,
    logMeal,
    editEntry,
    removeEntry,
    removeEntries,
    updateLoggedMeal,
    removeLoggedMeal,
    restoreEntries,
    copyToDate,
    importBackup,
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
