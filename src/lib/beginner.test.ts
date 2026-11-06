import { describe, expect, it } from "vitest";
import { calculateMacroPlan, checkAnswers } from "./macroCalculator";
import { translateGrams, formatCount } from "./foodEquivalents";
import { macroTag } from "./macroProfile";
import { zoneStatus } from "./nutrition";
import { dayWins, firstWeekChecklist, loggingStreak } from "./wins";
import { FOOD_CATALOG, searchCatalog } from "./foodCatalog";
import { calculateCaloriesFromMacros } from "./nutrition";
import { cleanBarcode, parseOffProduct } from "./openFoodFacts";
import { buildEntry } from "./diary";
import { formatQuantity } from "./units";
import type { FoodSnapshot } from "./types";

describe("macro calculator", () => {
  const base = { sex: "female" as const, age: 30, heightFt: 5, heightIn: 6, weightLb: 160, activity: "moderate" as const, goal: "maintain" as const };

  it("matches Mifflin-St Jeor maintenance", () => {
    const p = calculateMacroPlan(base);
    // 10*72.57 + 6.25*167.64 - 150 - 161 = 1462 → x1.55 = 2266
    expect(p.bmr).toBe(1460);
    expect(p.maintenance).toBe(2270);
    expect(p.calories).toBe(2270);
    expect(p.protein).toBe(110); // 0.7 g/lb x 160 = 112 → 110
  });

  it("macros add back up to the calorie target", () => {
    for (const goal of ["lose", "maintain", "gain", "recomp"] as const) {
      const p = calculateMacroPlan({ ...base, goal });
      const total = calculateCaloriesFromMacros(p);
      expect(Math.abs(total - p.calories)).toBeLessThanOrEqual(40);
    }
  });

  it("uses a gentle deficit and never goes below the floor", () => {
    const lose = calculateMacroPlan({ ...base, goal: "lose" });
    expect(lose.adjustment).toBeGreaterThanOrEqual(-500);
    const tiny = calculateMacroPlan({ ...base, age: 70, heightFt: 4, heightIn: 10, weightLb: 100, activity: "sedentary", goal: "lose" });
    expect(tiny.calories).toBeGreaterThanOrEqual(1200);
    expect(tiny.floored).toBe(true);
  });

  it("starts recomp near maintenance with more protein", () => {
    const maintain = calculateMacroPlan(base);
    const recomp = calculateMacroPlan({ ...base, goal: "recomp" });
    expect(recomp.calories).toBe(maintain.calories);
    expect(recomp.protein).toBeGreaterThan(maintain.protein);
    expect(recomp.adjustment).toBe(0);
  });

  it("refuses teens and bad numbers", () => {
    expect(checkAnswers({ ...base, age: 15 })[0].message).toMatch(/adults/);
    expect(checkAnswers({ ...base, weightLb: 20 })).toHaveLength(1);
    expect(checkAnswers(base)).toHaveLength(0);
  });
});

describe("food translations", () => {
  it("picks realistic amounts", () => {
    const t = translateGrams("protein", 52);
    expect(t.length).toBe(2);
    expect(t[0].text).toMatch(/chicken|tuna|yogurt|protein powder/);
    expect(translateGrams("protein", 3)).toEqual([]);
    expect(formatCount(1.5)).toBe("1½");
    expect(formatCount(0.5)).toBe("½");
  });
});

describe("macro badges", () => {
  it("labels foods by where calories come from", () => {
    expect(macroTag({ protein: 31, carbs: 0, fat: 3.6 })).toBe("protein");
    expect(macroTag({ protein: 1.3, carbs: 27, fat: 0.4 })).toBe("carbs");
    expect(macroTag({ protein: 0, carbs: 0, fat: 14 })).toBe("fat");
    expect(macroTag({ protein: 6.3, carbs: 0.4, fat: 4.8 })).toBe("protein-fat");
    expect(macroTag({ protein: 0.2, carbs: 0.5, fat: 0 })).toBe("light");
  });
});

describe("zones", () => {
  it("treats within 10% as in the zone", () => {
    expect(zoneStatus(140, 150)).toBe("zone");
    expect(zoneStatus(130, 150)).toBe("under");
    expect(zoneStatus(170, 150)).toBe("over");
    expect(zoneStatus(10, 0)).toBe("none");
  });
});

describe("wins", () => {
  const food: FoodSnapshot = { name: "Chicken", servingAmount: 100, servingUnit: "g", calories: 165, protein: 31, carbs: 0, fat: 3.6 };
  const e = (date: string, mealType: "breakfast" | "lunch" | "dinner" | "snacks" = "lunch", q = 100) =>
    buildEntry({ userId: "u", date, mealType, foodId: null, food, quantity: q, unit: "g" });

  it("counts streaks through yesterday or today", () => {
    expect(loggingStreak([e("2026-11-04"), e("2026-11-03"), e("2026-11-01")], "2026-11-04")).toEqual({ days: 2, includesToday: true });
    expect(loggingStreak([e("2026-11-03"), e("2026-11-02")], "2026-11-04")).toEqual({ days: 2, includesToday: false });
    expect(loggingStreak([], "2026-11-04").days).toBe(0);
  });

  it("finds daily wins", () => {
    const goals = { calorieGoal: 2000, proteinGoal: 150, carbGoal: 200, fatGoal: 65 };
    const wins = dayWins([e("d", "breakfast", 160), e("d", "lunch", 160), e("d", "dinner", 160)], goals).map((w) => w.id);
    expect(wins).toContain("three-meals");
    expect(wins).toContain("protein");
    expect(dayWins([], goals)).toEqual([]);
  });

  it("builds the first-week checklist", () => {
    const steps = firstWeekChecklist({ flags: { quiz: true }, entries: [], foods: [], meals: [], builtInNames: new Set() });
    expect(steps.filter((s) => s.done).map((s) => s.id)).toEqual(["quiz"]);
  });
});

describe("food library", () => {
  it("has 100+ foods whose calories roughly match their macros", () => {
    expect(FOOD_CATALOG.length).toBeGreaterThanOrEqual(100);
    expect(new Set(FOOD_CATALOG.map((f) => f.id)).size).toBe(FOOD_CATALOG.length);
    for (const f of FOOD_CATALOG) {
      if (f.note?.includes("Alcohol")) continue;
      const fromMacros = calculateCaloriesFromMacros(f);
      // Labels round and fiber counts as carbs, so allow some slack.
      expect(Math.abs(fromMacros - f.calories), f.name).toBeLessThanOrEqual(Math.max(12, f.calories * 0.16));
    }
  });

  it("searches by words", () => {
    expect(searchCatalog("greek")[0].name).toMatch(/Greek yogurt/);
    expect(searchCatalog("rice cooked").length).toBe(2);
  });

  it("pluralizes custom units nicely", () => {
    expect(formatQuantity(2, "box")).toBe("2 boxes");
    expect(formatQuantity(12, "fl oz")).toBe("12 fl oz");
  });
});

describe("barcode lookups", () => {
  it("cleans barcode input", () => {
    expect(cleanBarcode(" 0 12345 67890 5 ")).toBe("012345678905");
    expect(cleanBarcode("123")).toBeNull();
  });

  it("uses per-serving values when the package has them", () => {
    const r = parseOffProduct("123", {
      product_name: "Crunchy Bar",
      brands: "Acme, Acme Foods",
      serving_size: "1 bar (40 g)",
      serving_quantity: 40,
      nutriments: { "energy-kcal_serving": 190, proteins_serving: 10, carbohydrates_serving: 22, fat_serving: 7, proteins_100g: 25 },
    })!;
    expect(r).toMatchObject({ name: "Crunchy Bar", brand: "Acme", servingAmount: 40, servingUnit: "g", calories: 190, protein: 10, per100: false });
  });

  it("scales per-100g values to the serving, or falls back to 100 g", () => {
    const scaled = parseOffProduct("1", { product_name: "Oats", serving_quantity: "40", nutriments: { "energy-kcal_100g": 375, proteins_100g: 12.5, carbohydrates_100g: 67.5, fat_100g: 7.5 } })!;
    expect(scaled).toMatchObject({ servingAmount: 40, calories: 150, protein: 5, carbs: 27, fat: 3 });
    const per100 = parseOffProduct("1", { product_name: "Juice", nutriments: { energy_100g: 184, carbohydrates_100g: 10.4 } })!;
    expect(per100).toMatchObject({ servingAmount: 100, per100: true, calories: 44, carbs: 10.4 });
    expect(parseOffProduct("1", { product_name: "Empty", nutriments: {} })).toBeNull();
  });
});
