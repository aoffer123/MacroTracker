import { describe, expect, it } from "vitest";
import { buildBackup, parseBackup, prepareImport } from "./backup";
import { buildEntry } from "./diary";
import type { Food, Meal, User } from "./types";

const user: User = { id: "u1", username: "liz", displayName: "Liz", calorieGoal: 1850, proteinGoal: 140, carbGoal: 180, fatGoal: 60, createdAt: "2026-10-01T00:00:00Z" };
const food: Food = {
  id: "food_1",
  userId: "u1",
  name: "Oats",
  servingAmount: 40,
  servingUnit: "g",
  calories: 150,
  protein: 5,
  carbs: 27,
  fat: 2.8,
  caloriesManual: false,
  createdAt: "2026-10-01T00:00:00Z",
  updatedAt: "2026-10-01T00:00:00Z",
};
const meal: Meal = { id: "meal_1", userId: "u1", name: "Bowl", items: [{ id: "i1", foodId: "food_1", food, quantity: 80, unit: "g" }], createdAt: "x", updatedAt: "x" };
const entry = buildEntry({ userId: "u1", date: "2026-10-19", mealType: "breakfast", foodId: "food_1", food, quantity: 80, unit: "g" });

describe("backups", () => {
  it("round-trips through JSON without user ids", () => {
    const text = JSON.stringify(buildBackup(user, [food], [meal], [entry]));
    expect(text).not.toContain('"userId"');
    const parsed = parseBackup(text);
    expect(parsed.foods).toHaveLength(1);
    expect(parsed.meals[0].items[0].foodId).toBe("food_1");
    expect(parsed.entries[0].nutrition.calories).toBe(300);
    expect(parsed.profile.calorieGoal).toBe(1850);
  });

  it("retains recipe yield in exports and treats older backups as one serving", () => {
    const multi = { ...meal, servings: 6 };
    const text = JSON.stringify(buildBackup(user, [food], [multi], []));
    expect(parseBackup(text).meals[0].servings).toBe(6);
    expect(prepareImport(parseBackup(text), "u2").meals[0].servings).toBe(6);
    const old = JSON.parse(text);
    delete old.meals[0].servings;
    expect(parseBackup(JSON.stringify(old)).meals[0].servings).toBe(1);
  });

  it("keeps ids by default and stamps the new owner", () => {
    const r = prepareImport(parseBackup(JSON.stringify(buildBackup(user, [food], [meal], [entry]))), "u2");
    expect(r.foods[0]).toMatchObject({ id: "food_1", userId: "u2" });
    expect(r.entries[0].userId).toBe("u2");
  });

  it("can remap ids while keeping links between records", () => {
    const r = prepareImport(parseBackup(JSON.stringify(buildBackup(user, [food], [meal], [entry]))), "u2", { freshIds: true });
    const newFoodId = r.foods[0].id;
    expect(newFoodId).not.toBe("food_1");
    expect(r.meals[0].items[0].foodId).toBe(newFoodId);
    expect(r.entries[0].foodId).toBe(newFoodId);
  });

  it("rejects files that aren't backups and skips bad records", () => {
    expect(() => parseBackup("not json")).toThrow();
    expect(() => parseBackup(JSON.stringify({ hello: 1 }))).toThrow();
    const b = JSON.parse(JSON.stringify(buildBackup(user, [food], [], [entry])));
    b.foods.push({ id: "bad", name: "", servingAmount: -1 });
    b.entries.push({ id: "bad", date: "nope" });
    const parsed = parseBackup(JSON.stringify(b));
    expect(parsed.foods).toHaveLength(1);
    expect(parsed.entries).toHaveLength(1);
  });
});
