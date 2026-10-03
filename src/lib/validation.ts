/**
 * Form validation with friendly messages. Each validator returns a map of
 * field → message; an empty map means the form is valid.
 */

export type FieldErrors<K extends string = string> = Partial<Record<K, string>>;

/** Parses a text input into a number, accepting commas as decimal points. */
export function parseNumber(value: string): number | null {
  const cleaned = value.trim().replace(",", ".");
  if (cleaned === "") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

export interface FoodFormValues {
  name: string;
  servingAmount: string;
  servingUnit: string;
  customUnit: string;
  protein: string;
  carbs: string;
  fat: string;
  calories: string;
}

export type FoodFormField = keyof FoodFormValues;

export function validateFoodForm(v: FoodFormValues): FieldErrors<FoodFormField> {
  const errors: FieldErrors<FoodFormField> = {};
  if (!v.name.trim()) errors.name = "Give this food a name.";

  const serving = parseNumber(v.servingAmount);
  if (serving === null) errors.servingAmount = "Enter a serving amount.";
  else if (serving <= 0) errors.servingAmount = "Serving amount must be more than 0.";

  if (v.servingUnit === "custom" && !v.customUnit.trim()) errors.customUnit = "Type a unit, like “bar” or “scoop”.";

  for (const key of ["protein", "carbs", "fat"] as const) {
    const n = parseNumber(v[key]);
    if (v[key].trim() !== "" && n === null) errors[key] = "That doesn’t look like a number.";
    else if (n !== null && n < 0) errors[key] = "Can’t be negative.";
  }

  if (v.calories.trim() !== "") {
    const c = parseNumber(v.calories);
    if (c === null) errors.calories = "That doesn’t look like a number.";
    else if (c < 0) errors.calories = "Can’t be negative.";
  }
  return errors;
}

export function validateQuantity(value: string): string | undefined {
  const n = parseNumber(value);
  if (n === null) return "Enter how much you had.";
  if (n <= 0) return "Quantity must be more than 0.";
  return undefined;
}

export function validateGoal(value: string, label: string): string | undefined {
  const n = parseNumber(value);
  if (n === null) return `Enter a ${label} goal.`;
  if (n < 0) return "Goals can’t be negative.";
  return undefined;
}

export function validateUsername(value: string, taken: string[]): string | undefined {
  const name = value.trim();
  if (!name) return "Enter a name to get started.";
  if (name.length > 32) return "Keep it under 32 characters.";
  if (taken.some((t) => t.toLowerCase() === name.toLowerCase())) return "That profile already exists. Tap it above to sign in.";
  return undefined;
}

export function hasErrors(errors: Record<string, unknown>): boolean {
  return Object.values(errors).some(Boolean);
}
