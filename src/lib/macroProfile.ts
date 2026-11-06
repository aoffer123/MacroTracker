/**
 * Plain-language labels so beginners learn which foods are which, without math:
 * "Protein-rich", "Mostly carbs", "Mostly fat", "Protein + fat", "Mixed".
 * Based on where a food's calories come from.
 */

import type { Nutrition } from "./types";

export type MacroTag = "protein" | "carbs" | "fat" | "protein-fat" | "balanced" | "light";

export const MACRO_TAG_LABELS: Record<MacroTag, string> = {
  protein: "Protein-rich",
  carbs: "Mostly carbs",
  fat: "Mostly fat",
  "protein-fat": "Protein + fat",
  balanced: "Mixed",
  light: "Very light",
};

export interface CalorieSplit {
  protein: number;
  carbs: number;
  fat: number;
}

/** Share of calories (0 to 1) from each macro. All zeros if there are none. */
export function calorieSplit(n: Pick<Nutrition, "protein" | "carbs" | "fat">): CalorieSplit {
  const p = Math.max(0, n.protein) * 4;
  const c = Math.max(0, n.carbs) * 4;
  const f = Math.max(0, n.fat) * 9;
  const total = p + c + f;
  if (total <= 0) return { protein: 0, carbs: 0, fat: 0 };
  return { protein: p / total, carbs: c / total, fat: f / total };
}

export function macroTag(n: Pick<Nutrition, "protein" | "carbs" | "fat">): MacroTag {
  const total = Math.max(0, n.protein) * 4 + Math.max(0, n.carbs) * 4 + Math.max(0, n.fat) * 9;
  if (total < 20) return "light";
  const s = calorieSplit(n);
  if (s.protein >= 0.4) return "protein";
  if (s.protein >= 0.25 && s.fat >= 0.45) return "protein-fat";
  if (s.carbs >= 0.55) return "carbs";
  if (s.fat >= 0.55) return "fat";
  return "balanced";
}
