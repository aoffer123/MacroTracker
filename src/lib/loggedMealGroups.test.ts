import { describe, expect, it } from "vitest";
import { copyEntries, expandMealToEntries, groupDiaryDisplayEntries, resizeLoggedMeal } from "./diary";
import { buildBackup, parseBackup, prepareImport } from "./backup";
import { calculateMealTotals } from "./nutrition";
import type { Food, Meal, User } from "./types";

const chicken: Food = {
  id: "f1", userId: "u1", name: "Chicken", servingAmount: 100, servingUnit: "g",
  calories: 200, protein: 35, carbs: 0, fat: 5, caloriesManual: true,
  createdAt: "2026-12-05", updatedAt: "2026-12-05",
};
const rice: Food = {
  ...chicken, id: "f2", name: "Rice", calories: 130, protein: 2.5, carbs: 28, fat: 0.2,
};
const meal: Meal = {
  id: "m1", userId: "u1", name: "Chicken bowls", servings: 8,
  items: [
    { id: "i1", foodId: chicken.id, food: chicken, quantity: 800, unit: "g" },
    { id: "i2", foodId: rice.id, food: rice, quantity: 400, unit: "g" },
  ],
  createdAt: "2026-12-05", updatedAt: "2026-12-05",
};
const target = { userId: "u1", date: "2026-12-05", mealType: "lunch" as const };
const foods = new Map([[chicken.id, chicken], [rice.id, rice]]);
const user: User = {
  id: "u1", username: "test", displayName: "Test", calorieGoal: 2000,
  proteinGoal: 100, carbGoal: 200, fatGoal: 70, createdAt: "2026-12-05",
};

describe("logged meal grouping", () => {
  it("preserves a shared meal identity for all ingredients and a new identity per log", () => {
    const first = expandMealToEntries(meal, foods, target);
    const second = expandMealToEntries(meal, foods, target);
    expect(first).toHaveLength(2);
    expect(first[0].mealGroup).toEqual(first[1].mealGroup);
    expect(first[0].mealGroup?.name).toBe("Chicken bowls");
    expect(first[0].mealGroup?.servings).toBe(1);
    expect(first[0].mealGroup?.id).not.toBe(second[0].mealGroup?.id);
    expect(groupDiaryDisplayEntries([...first, ...second])).toHaveLength(2);
  });

  it("rescales all ingredients and totals for fractional servings", () => {
    const original = expandMealToEntries(meal, foods, target);
    const half = resizeLoggedMeal(original, 0.5);
    expect(half[0].quantity).toBe(50);
    expect(half[1].quantity).toBe(25);
    expect(half[0].mealGroup?.servings).toBe(0.5);
    expect(calculateMealTotals(half).calories).toBe(half[0].nutrition.calories + half[1].nutrition.calories);
    const doubled = resizeLoggedMeal(half, 2, "dinner");
    expect(doubled[0].quantity).toBe(200);
    expect(doubled[1].quantity).toBe(100);
    expect(doubled.every((entry) => entry.mealType === "dinner")).toBe(true);
    expect(original[0].quantity).toBe(100);
  });

  it("copies meal group identity to a new one for each copy", () => {
    const entries = expandMealToEntries(meal, foods, target);
    const copies = copyEntries(entries, "2026-12-06");
    expect(copies[0].mealGroup?.id).toBe(copies[1].mealGroup?.id);
    expect(copies[0].mealGroup?.id).not.toBe(entries[0].mealGroup?.id);
    expect(copies[0].date).toBe("2026-12-06");
    expect(copies[0].mealGroup?.name).toBe("Chicken bowls");
  });

  it("shows legacy food entries individually alongside saved meals", () => {
    const saved = expandMealToEntries(meal, foods, target);
    const food = { ...saved[0], id: "solo", mealGroup: undefined };
    const displayed = groupDiaryDisplayEntries([food, ...saved]);
    expect(displayed.map((x) => x.kind)).toEqual(["food", "meal"]);
    if (displayed[1].kind === "meal") expect(displayed[1].entries).toHaveLength(2);
  });

  it("round-trips meal group metadata through backups and remaps when importing with fresh IDs", () => {
    const entries = expandMealToEntries(meal, foods, target);
    const backup = parseBackup(JSON.stringify(buildBackup(user, [chicken, rice], [meal], entries)));
    expect(backup.entries[0].mealGroup?.id).toBe(backup.entries[1].mealGroup?.id);
    const imported = prepareImport(backup, "u2", { freshIds: true });
    expect(imported.entries[0].mealGroup?.id).toBe(imported.entries[1].mealGroup?.id);
    expect(imported.entries[0].mealGroup?.id).not.toBe(entries[0].mealGroup?.id);
    expect(imported.entries[0].mealGroup?.sourceMealId).toBe(imported.meals[0].id);
  });
});
