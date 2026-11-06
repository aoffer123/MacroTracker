/**
 * Turns "52 g of protein left" into something you can picture:
 * "about 1½ chicken breasts or 3 Greek yogurts".
 */

export type MacroKey = "protein" | "carbs" | "fat";

interface Equivalent {
  emoji: string;
  one: string;
  many: string;
  /** Grams of this macro in one. */
  grams: number;
}

export const EQUIVALENTS: Record<MacroKey, Equivalent[]> = {
  protein: [
    { emoji: "🍗", one: "chicken breast (4 oz)", many: "chicken breasts (4 oz)", grams: 35 },
    { emoji: "🥣", one: "Greek yogurt cup", many: "Greek yogurt cups", grams: 17 },
    { emoji: "🥚", one: "egg", many: "eggs", grams: 6 },
    { emoji: "🐟", one: "can of tuna", many: "cans of tuna", grams: 25 },
    { emoji: "🥤", one: "scoop of protein powder", many: "scoops of protein powder", grams: 24 },
    { emoji: "🧀", one: "string cheese", many: "string cheeses", grams: 7 },
  ],
  carbs: [
    { emoji: "🍌", one: "banana", many: "bananas", grams: 27 },
    { emoji: "🍚", one: "cup of cooked rice", many: "cups of cooked rice", grams: 45 },
    { emoji: "🍞", one: "slice of bread", many: "slices of bread", grams: 14 },
    { emoji: "🍎", one: "apple", many: "apples", grams: 25 },
    { emoji: "🍝", one: "cup of cooked pasta", many: "cups of cooked pasta", grams: 43 },
    { emoji: "🥔", one: "medium potato", many: "medium potatoes", grams: 37 },
  ],
  fat: [
    { emoji: "🥜", one: "tbsp of peanut butter", many: "tbsp of peanut butter", grams: 8 },
    { emoji: "🥑", one: "half an avocado", many: "avocado halves", grams: 15 },
    { emoji: "🫒", one: "tbsp of olive oil", many: "tbsp of olive oil", grams: 14 },
    { emoji: "🌰", one: "small handful of almonds", many: "small handfuls of almonds", grams: 14 },
    { emoji: "🧀", one: "slice of cheese", many: "slices of cheese", grams: 9 },
  ],
};

/** Below these, you're basically there. */
export const NEARLY_DONE: Record<MacroKey, number> = { protein: 5, carbs: 8, fat: 3 };

export function formatCount(n: number): string {
  const whole = Math.floor(n);
  const half = n - whole >= 0.5;
  if (whole === 0) return "½";
  return half ? `${whole}½` : String(whole);
}

export interface Translation {
  emoji: string;
  text: string;
}

/** Up to `limit` friendly options that come closest to the grams left. */
export function translateGrams(macro: MacroKey, gramsLeft: number, limit = 2): Translation[] {
  if (!(gramsLeft >= NEARLY_DONE[macro])) return [];
  const scored = EQUIVALENTS[macro].map((eq, index) => {
    const raw = gramsLeft / eq.grams;
    const count = Math.max(0.5, Math.round(raw * 2) / 2);
    const error = Math.abs(count * eq.grams - gramsLeft) / gramsLeft;
    // Prefer amounts people actually eat (1 to 3), then accuracy, then list order.
    const awkward = count < 1 ? 0.3 : count > 4 ? 0.4 + (count - 4) * 0.1 : 0;
    return { eq, count, score: error + awkward + index * 0.01 };
  });
  return scored
    .sort((a, b) => a.score - b.score)
    .slice(0, limit)
    .map(({ eq, count }) => ({ emoji: eq.emoji, text: `${formatCount(count)} ${count <= 1 ? eq.one : eq.many}` }));
}
