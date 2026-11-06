/**
 * Gentle encouragement: logging streaks, daily wins and the first-week
 * checklist. All pure functions over the user's own data.
 */

import { addDays } from "./date";
import { calculateDailyTotals, zoneStatus } from "./nutrition";
import type { DiaryEntry, Food, ISODate, MacroGoals, Meal } from "./types";

export interface Streak {
  /** Consecutive days with at least one food logged. */
  days: number;
  /** False when the streak runs through yesterday and today isn't logged yet. */
  includesToday: boolean;
}

export function loggingStreak(entries: DiaryEntry[], today: ISODate): Streak {
  const days = new Set(entries.map((e) => e.date));
  const includesToday = days.has(today);
  let cursor = includesToday ? today : addDays(today, -1);
  let count = 0;
  while (days.has(cursor)) {
    count += 1;
    cursor = addDays(cursor, -1);
  }
  return { days: count, includesToday };
}

export interface Win {
  id: string;
  emoji: string;
  label: string;
}

export function dayWins(entries: DiaryEntry[], goals: MacroGoals): Win[] {
  if (!entries.length) return [];
  const wins: Win[] = [{ id: "logged", emoji: "📝", label: "Logged your food" }];
  const meals = new Set(entries.map((e) => e.mealType).filter((m) => m !== "snacks"));
  if (meals.size >= 3) wins.push({ id: "three-meals", emoji: "🍽️", label: "Logged all 3 meals" });

  const t = calculateDailyTotals(entries);
  const protein = zoneStatus(t.protein, goals.proteinGoal);
  if (protein === "zone" || protein === "over") wins.push({ id: "protein", emoji: "💪", label: "Hit your protein goal" });
  if (zoneStatus(t.calories, goals.calorieGoal) === "zone") wins.push({ id: "calories", emoji: "🎯", label: "Calories in the zone" });
  if (
    zoneStatus(t.protein, goals.proteinGoal) === "zone" &&
    zoneStatus(t.carbs, goals.carbGoal) === "zone" &&
    zoneStatus(t.fat, goals.fatGoal) === "zone"
  ) {
    wins.push({ id: "all-zone", emoji: "🌟", label: "All 3 macros in the zone" });
  }
  return wins;
}

export const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100];

export function streakMessage(s: Streak): string {
  if (s.days === 0) return "Log a food today to start a streak";
  if (!s.includesToday) return `${s.days}-day streak. Log today to keep it going`;
  if (STREAK_MILESTONES.includes(s.days)) return `${s.days}-day streak! That's a milestone 🎉`;
  return `${s.days}-day streak`;
}

// ---------- First-week checklist ----------

export type ChecklistStepId = "quiz" | "learn" | "log" | "create" | "meal";

export interface ChecklistStep {
  id: ChecklistStepId;
  label: string;
  hint: string;
  done: boolean;
}

export interface ChecklistInput {
  flags: Partial<Record<"quiz" | "learn" | "create", boolean>>;
  entries: DiaryEntry[];
  foods: Food[];
  meals: Meal[];
  /** Names of foods that come pre-loaded or from the built-in library (don't count as "your own"). */
  builtInNames: Set<string>;
}

export function firstWeekChecklist({ flags, entries, foods, meals, builtInNames }: ChecklistInput): ChecklistStep[] {
  const madeOwnFood = flags.create || foods.some((f) => !builtInNames.has(f.name.toLowerCase()));
  return [
    { id: "quiz", label: "Find your macros", hint: "2-minute quiz in Learn", done: Boolean(flags.quiz) },
    { id: "learn", label: "Learn what macros are", hint: "Quick read in Learn", done: Boolean(flags.learn) },
    { id: "log", label: "Log your first food", hint: "Tap the + button", done: entries.length > 0 },
    { id: "create", label: "Create your own food", hint: "From a nutrition label or barcode", done: Boolean(madeOwnFood) },
    { id: "meal", label: "Save a meal you eat often", hint: "My Foods → Meals", done: meals.length > 0 },
  ];
}
