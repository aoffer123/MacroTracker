/**
 * Measurement units and conversions.
 *
 * Mass units convert to each other and volume units convert to each other.
 * Count-style units (servings, pieces, slices, custom) only match themselves.
 */

export interface UnitOption {
  value: string;
  label: string;
  short: string;
}

export const UNIT_OPTIONS: UnitOption[] = [
  { value: "g", label: "grams", short: "g" },
  { value: "oz", label: "ounces", short: "oz" },
  { value: "ml", label: "milliliters", short: "ml" },
  { value: "cup", label: "cups", short: "cup" },
  { value: "tbsp", label: "tablespoons", short: "tbsp" },
  { value: "tsp", label: "teaspoons", short: "tsp" },
  { value: "fl oz", label: "fluid ounces", short: "fl oz" },
  { value: "serving", label: "servings", short: "serving" },
  { value: "piece", label: "pieces", short: "piece" },
  { value: "slice", label: "slices", short: "slice" },
];

const MASS_IN_GRAMS: Record<string, number> = { g: 1, oz: 28.3495 };
const VOLUME_IN_ML: Record<string, number> = { ml: 1, cup: 236.588, tbsp: 14.7868, tsp: 4.92892, "fl oz": 29.5735 };

export function isPresetUnit(unit: string): boolean {
  return UNIT_OPTIONS.some((u) => u.value === unit);
}

/** Converts an amount between units, or returns null if they are not compatible. */
export function convertQuantity(amount: number, from: string, to: string): number | null {
  if (from === to) return amount;
  if (from in MASS_IN_GRAMS && to in MASS_IN_GRAMS) {
    return (amount * MASS_IN_GRAMS[from]) / MASS_IN_GRAMS[to];
  }
  if (from in VOLUME_IN_ML && to in VOLUME_IN_ML) {
    return (amount * VOLUME_IN_ML[from]) / VOLUME_IN_ML[to];
  }
  return null;
}

/** Units a food with the given serving unit can be logged in. */
export function compatibleUnits(servingUnit: string): string[] {
  if (servingUnit in MASS_IN_GRAMS) return Object.keys(MASS_IN_GRAMS);
  if (servingUnit in VOLUME_IN_ML) return Object.keys(VOLUME_IN_ML);
  return [servingUnit];
}

/** Human-friendly "150 g", "2 tbsp", "1 bar" / "3 slices". */
export function formatQuantity(amount: number, unit: string): string {
  const n = formatAmount(amount);
  const short = UNIT_OPTIONS.find((u) => u.value === unit)?.short ?? unit;
  const countable = !(unit in MASS_IN_GRAMS) && !(unit in VOLUME_IN_ML);
  const plural = countable && amount !== 1 && !short.endsWith("s") ? pluralize(short) : short;
  return `${n} ${plural}`;
}

function pluralize(word: string): string {
  if (/(x|ch|sh)$/.test(word)) return `${word}es`;
  return `${word}s`;
}

export function formatAmount(amount: number): string {
  return Number.isInteger(amount) ? String(amount) : String(Math.round(amount * 100) / 100);
}
