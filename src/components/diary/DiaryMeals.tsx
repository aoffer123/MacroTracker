"use client";

import { groupEntriesByMeal } from "@/lib/nutrition";
import { MEAL_TYPES, type DiaryEntry, type ISODate } from "@/lib/types";
import { MealSection } from "./MealSection";

export function DiaryMeals({ date, entries }: { date: ISODate; entries: DiaryEntry[] }) {
  const grouped = groupEntriesByMeal(entries);
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      {MEAL_TYPES.map((m) => (
        <MealSection key={m} mealType={m} date={date} entries={grouped[m]} />
      ))}
    </div>
  );
}
