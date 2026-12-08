import { describe, expect, it } from "vitest";
import { expandMealToEntries, portionMealItems } from "./diary";
import { mealServings } from "./meals";
import { calculateMealTotals } from "./nutrition";
import type { Food, Meal } from "./types";

const food: Food = {
  id: "f1", userId: "u1", name: "Test ingredient", servingAmount: 100, servingUnit: "g",
  calories: 200, protein: 10, carbs: 20, fat: 5, caloriesManual: true,
  createdAt: "2026-10-01", updatedAt: "2026-10-01",
};
const meal: Meal = {
  id: "m1", userId: "u1", name: "Large batch", servings: 4,
  items: [{ id: "i1", foodId: "f1", food, quantity: 400, unit: "g" }],
  createdAt: "2026-10-01", updatedAt: "2026-10-01",
};
const target = { userId: "u1", date: "2026-12-05", mealType: "dinner" as const };

describe("meal servings", () => {
  it("defaults legacy meals to one portion", () => {
    const legacy = { ...meal, servings: undefined };
    expect(mealServings(legacy)).toBe(1);
    expect(expandMealToEntries(legacy, new Map([[food.id, food]]), target)[0].quantity).toBe(400);
  });

  it("scales ingredients for one serving from a batch", () => {
    const entries = expandMealToEntries(meal, new Map([[food.id, food]]), target);
    expect(entries[0].quantity).toBe(100);
    expect(entries[0].nutrition).toMatchObject({ calories: 200, protein: 10, carbs: 20, fat: 5 });
  });

  it("supports half or multiple servings without modifying the saved meal", () => {
    const map = new Map([[food.id, food]]);
    expect(expandMealToEntries(meal, map, target, 0.5)[0].quantity).toBe(50);
    expect(expandMealToEntries(meal, map, target, 2)[0].nutrition.calories).toBe(400);
    expect(meal.items[0].quantity).toBe(400);
    expect(calculateMealTotals(portionMealItems(meal, map, 2)).calories).toBe(400);
  });

  it("rejects invalid serving quantities", () => {
    expect(() => portionMealItems(meal, new Map(), 0)).toThrow();
    expect(() => portionMealItems(meal, new Map(), -1)).toThrow();
    expect(() => portionMealItems(meal, new Map(), Number.NaN)).toThrow();
  });
});
