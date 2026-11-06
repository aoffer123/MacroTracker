/**
 * Barcode lookups through Open Food Facts (free, open, volunteer-built).
 * https://world.openfoodfacts.org/data
 *
 * Coverage and accuracy vary, so results always open in the Create Food form
 * for the user to check against the package before saving.
 */

import { round } from "./nutrition";

export interface BarcodeFood {
  barcode: string;
  name: string;
  brand?: string;
  servingAmount: number;
  servingUnit: string;
  /** Text from the package, e.g. "1 bar (40 g)". */
  servingLabel?: string;
  calories: number | null;
  protein: number;
  carbs: number;
  fat: number;
  /** True when we had to fall back to "per 100 g". */
  per100: boolean;
}

/** Digits only, 8 to 14 long (EAN-8, UPC-E, UPC-A, EAN-13, GTIN-14). */
export function cleanBarcode(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 14 ? digits : null;
}

type Nutriments = Record<string, number | string | undefined>;

interface OffProduct {
  product_name?: string;
  product_name_en?: string;
  generic_name?: string;
  brands?: string;
  serving_size?: string;
  serving_quantity?: number | string;
  serving_quantity_unit?: string;
  nutriments?: Nutriments;
}

const num = (v: unknown): number | null => {
  const n = typeof v === "string" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) && n >= 0 ? n : null;
};

function kcal(n: Nutriments, suffix: "serving" | "100g"): number | null {
  const direct = num(n[`energy-kcal_${suffix}`]);
  if (direct !== null) return direct;
  const kj = num(n[`energy_${suffix}`]) ?? num(n[`energy-kj_${suffix}`]);
  return kj === null ? null : kj / 4.184;
}

/** Converts an Open Food Facts product into a food we can prefill. Pure; tested. */
export function parseOffProduct(barcode: string, product: OffProduct): BarcodeFood | null {
  const n = product.nutriments ?? {};
  const name = (product.product_name_en || product.product_name || product.generic_name || "").trim();
  const brand = product.brands?.split(",")[0]?.trim() || undefined;

  const servingQty = num(product.serving_quantity);
  const servingUnit = (product.serving_quantity_unit || "g").toLowerCase() === "ml" ? "ml" : "g";

  const perServing = {
    calories: kcal(n, "serving"),
    protein: num(n.proteins_serving),
    carbs: num(n.carbohydrates_serving),
    fat: num(n.fat_serving),
  };
  const per100 = {
    calories: kcal(n, "100g"),
    protein: num(n.proteins_100g),
    carbs: num(n.carbohydrates_100g),
    fat: num(n.fat_100g),
  };

  const hasServing = servingQty && servingQty > 0 && [perServing.protein, perServing.carbs, perServing.fat].some((v) => v !== null);
  const has100 = [per100.protein, per100.carbs, per100.fat].some((v) => v !== null);
  if (!hasServing && !has100) return null;

  let values: typeof perServing;
  let usedPer100 = false;
  if (hasServing) {
    values = perServing;
  } else if (servingQty && servingQty > 0) {
    // Scale the per-100 values to the package's serving.
    const f = servingQty / 100;
    values = {
      calories: per100.calories === null ? null : per100.calories * f,
      protein: per100.protein === null ? null : per100.protein * f,
      carbs: per100.carbs === null ? null : per100.carbs * f,
      fat: per100.fat === null ? null : per100.fat * f,
    };
  } else {
    values = per100;
    usedPer100 = true;
  }

  return {
    barcode,
    name: name || (brand ? `${brand} product` : "Scanned food"),
    brand,
    servingAmount: usedPer100 ? 100 : round(servingQty!, 1),
    servingUnit,
    servingLabel: product.serving_size?.trim() || undefined,
    calories: values.calories === null ? null : round(values.calories),
    protein: round(values.protein ?? 0, 1),
    carbs: round(values.carbs ?? 0, 1),
    fat: round(values.fat ?? 0, 1),
    per100: usedPer100,
  };
}

export class LookupError extends Error {}

export async function lookupBarcode(rawCode: string, signal?: AbortSignal): Promise<BarcodeFood | null> {
  const code = cleanBarcode(rawCode);
  if (!code) throw new LookupError("That doesn’t look like a barcode number. It should be 8 to 14 digits.");
  const fields = "product_name,product_name_en,generic_name,brands,serving_size,serving_quantity,serving_quantity_unit,nutriments";
  let res: Response;
  try {
    res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${fields}`, { signal });
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;
    throw new LookupError("Couldn’t reach the food database. Check your internet connection and try again.");
  }
  if (res.status === 404) return null;
  if (!res.ok) throw new LookupError("The food database is busy right now. Try again in a minute.");
  const data = (await res.json()) as { status?: number; product?: OffProduct };
  if (!data.product || data.status === 0) return null;
  return parseOffProduct(code, data.product);
}
