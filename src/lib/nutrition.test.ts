import { describe, expect, it } from "vitest";
import {
  calculateCaloriesFromMacros,
  calculateDailyTotals,
  calculateMealTotals,
  calculateRemainingMacros,
  scaleNutritionByQuantity,
} from "./nutrition";
import { buildEntry } from "./diary";
import type { FoodSnapshot } from "./types";

const chicken: FoodSnapshot = { name: "Chicken Breast", servingAmount: 100, servingUnit: "g", protein: 31, carbs: 0, fat: 3.6, calories: 156.4 };
const generic: FoodSnapshot = { name: "Test", servingAmount: 100, servingUnit: "g", protein: 20, carbs: 10, fat: 5, calories: 200 };

describe("calculateCaloriesFromMacros", () => {
  it("uses 4/4/9 calories per gram", () => {
    expect(calculateCaloriesFromMacros({ protein: 31, carbs: 0, fat: 3.6 })).toBe(156.4);
    expect(calculateCaloriesFromMacros({ protein: 10, carbs: 10, fat: 10 })).toBe(170);
  });
  it("treats blanks and negatives as zero", () => {
    expect(calculateCaloriesFromMacros({ protein: -3, carbs: 0, fat: 0 })).toBe(0);
    expect(calculateCaloriesFromMacros({ protein: NaN, carbs: 5, fat: 0 })).toBe(20);
  });
});

describe("scaleNutritionByQuantity", () => {
  it("scales by quantity / serving amount", () => {
    expect(scaleNutritionByQuantity(generic, 150)).toEqual({ calories: 300, protein: 30, carbs: 15, fat: 7.5 });
  });
  it("converts compatible units", () => {
    const oz = scaleNutritionByQuantity(chicken, 4, "oz");
    expect(oz.protein).toBeCloseTo(35.2, 1);
  });
  it("returns zeros for an invalid quantity", () => {
    expect(scaleNutritionByQuantity(generic, 0).calories).toBe(0);
  });
});

describe("totals", () => {
  it("sums meal items and diary entries", () => {
    const items = [
      { id: "1", foodId: null, food: generic, quantity: 100, unit: "g" },
      { id: "2", foodId: null, food: chicken, quantity: 200, unit: "g" },
    ];
    expect(calculateMealTotals(items)).toEqual({ calories: 512.8, protein: 82, carbs: 10, fat: 12.2 });

    const entries = items.map((i) => buildEntry({ userId: "u", date: "2026-10-03", mealType: "lunch", foodId: null, food: i.food, quantity: i.quantity, unit: i.unit }));
    expect(calculateDailyTotals(entries).calories).toBe(512.8);
  });

  it("computes remaining (negative means over)", () => {
    const remaining = calculateRemainingMacros(
      { calorieGoal: 2000, proteinGoal: 150, carbGoal: 200, fatGoal: 65 },
      { calories: 1450, protein: 112, carbs: 135, fat: 70 },
    );
    expect(remaining).toEqual({ calories: 550, protein: 38, carbs: 65, fat: -5 });
  });
});
