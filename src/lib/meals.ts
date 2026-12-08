import type { Meal, MealType } from "./types";

export const MEAL_LABELS: Record<MealType, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snacks: "Snacks",
};

/** Sensible default section based on time of day. */
export function suggestMealType(date = new Date()): MealType {
  const h = date.getHours();
  if (h < 10) return "breakfast";
  if (h < 15) return "lunch";
  if (h < 21) return "dinner";
  return "snacks";
}

/** Saved meals created before serving support count as one serving. */
export function mealServings(meal: Pick<Meal, "servings">): number {
  const count = meal.servings;
  return typeof count === "number" && Number.isInteger(count) && count >= 1 && count <= 1000
    ? count
    : 1;
}
