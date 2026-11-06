/**
 * Built-in library of everyday foods so beginners don't have to type labels.
 *
 * Values are typical averages based on USDA FoodData Central (SR Legacy /
 * Foundation foods) for the stated serving. Brands vary, so a package label
 * always wins. Choosing one of these copies it into the user's My Foods.
 */

import type { Food } from "./types";

export type CatalogCategory = "Protein" | "Dairy & eggs" | "Grains & starches" | "Fruit" | "Vegetables" | "Beans & plant protein" | "Fats, nuts & extras" | "Snacks & treats" | "Drinks";

export const CATALOG_CATEGORIES: CatalogCategory[] = [
  "Protein",
  "Dairy & eggs",
  "Beans & plant protein",
  "Grains & starches",
  "Fruit",
  "Vegetables",
  "Fats, nuts & extras",
  "Snacks & treats",
  "Drinks",
];

export interface CatalogFood {
  id: string;
  category: CatalogCategory;
  name: string;
  servingAmount: number;
  servingUnit: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  /** Shown under the name, e.g. why calories don't match the macros. */
  note?: string;
}

type Row = [CatalogCategory, string, number, string, number, number, number, number, string?];

// [category, name, serving amount, unit, calories, protein g, carbs g, fat g, note]
const ROWS: Row[] = [
  // Protein
  ["Protein", "Chicken breast, skinless, cooked", 4, "oz", 187, 35, 0, 4.1],
  ["Protein", "Chicken thigh, skinless, cooked", 4, "oz", 237, 29.5, 0, 12.4],
  ["Protein", "Ground beef 90% lean, cooked", 4, "oz", 246, 29.6, 0, 13.3],
  ["Protein", "Ground turkey 93% lean, raw", 4, "oz", 170, 21, 0, 9],
  ["Protein", "Salmon, cooked", 4, "oz", 234, 25, 0, 14.1],
  ["Protein", "Tuna, canned in water, drained", 1, "can", 120, 26, 0, 1, "1 can = about 4 oz drained"],
  ["Protein", "Shrimp, cooked", 4, "oz", 112, 27.2, 0.2, 0.3],
  ["Protein", "Tilapia, cooked", 4, "oz", 145, 29.7, 0, 3],
  ["Protein", "Pork tenderloin, cooked", 4, "oz", 162, 29.7, 0, 4],
  ["Protein", "Sirloin steak, lean, cooked", 4, "oz", 206, 34, 0, 7.5],
  ["Protein", "Bacon, cooked", 1, "slice", 43, 3, 0.1, 3.3],
  ["Protein", "Deli turkey", 2, "oz", 60, 10, 2, 1],
  ["Protein", "Whey protein powder", 1, "scoop", 120, 24, 3, 1.5, "Typical; check your tub"],
  ["Protein", "Protein shake, ready-to-drink", 1, "bottle", 160, 30, 4, 2.5, "Typical; check your bottle"],

  // Dairy & eggs
  ["Dairy & eggs", "Egg, large", 1, "piece", 72, 6.3, 0.4, 4.8],
  ["Dairy & eggs", "Egg whites, liquid", 3, "tbsp", 25, 5, 0.3, 0],
  ["Dairy & eggs", "Greek yogurt, plain nonfat", 170, "g", 100, 17.3, 6.1, 0.7, "About one 6 oz cup"],
  ["Dairy & eggs", "Greek yogurt, plain whole milk", 170, "g", 165, 15.3, 6.6, 8.5],
  ["Dairy & eggs", "Cottage cheese, 2%", 0.5, "cup", 92, 11.9, 5.4, 2.6],
  ["Dairy & eggs", "Milk, 2%", 1, "cup", 122, 8.1, 11.7, 4.8],
  ["Dairy & eggs", "Milk, skim", 1, "cup", 83, 8.3, 12.2, 0.2],
  ["Dairy & eggs", "Milk, whole", 1, "cup", 149, 7.7, 11.7, 7.9],
  ["Dairy & eggs", "Almond milk, unsweetened", 1, "cup", 30, 1, 1, 2.5],
  ["Dairy & eggs", "Cheddar cheese", 1, "oz", 114, 7, 0.4, 9.4],
  ["Dairy & eggs", "Mozzarella, part-skim", 1, "oz", 72, 6.9, 0.8, 4.5],
  ["Dairy & eggs", "String cheese", 1, "piece", 80, 7, 1, 5.5],
  ["Dairy & eggs", "Cream cheese", 1, "tbsp", 51, 0.9, 0.8, 5],
  ["Dairy & eggs", "Half and half", 1, "tbsp", 20, 0.4, 0.6, 1.7],

  // Beans & plant protein
  ["Beans & plant protein", "Black beans, cooked", 0.5, "cup", 114, 7.6, 20.4, 0.5],
  ["Beans & plant protein", "Chickpeas, cooked", 0.5, "cup", 134, 7.3, 22.5, 2.1],
  ["Beans & plant protein", "Lentils, cooked", 0.5, "cup", 115, 8.9, 19.9, 0.4],
  ["Beans & plant protein", "Edamame, shelled", 0.5, "cup", 94, 9.2, 6.9, 4],
  ["Beans & plant protein", "Tofu, firm", 100, "g", 144, 17.3, 2.8, 8.7],
  ["Beans & plant protein", "Hummus", 2, "tbsp", 50, 2.4, 4.3, 2.9],

  // Grains & starches
  ["Grains & starches", "White rice, cooked", 1, "cup", 205, 4.3, 44.5, 0.4],
  ["Grains & starches", "Brown rice, cooked", 1, "cup", 218, 4.5, 45.8, 1.6],
  ["Grains & starches", "Quinoa, cooked", 1, "cup", 222, 8.1, 39.4, 3.6],
  ["Grains & starches", "Pasta, cooked", 1, "cup", 221, 8.1, 43.2, 1.3],
  ["Grains & starches", "Rolled oats, dry", 0.5, "cup", 150, 5, 27, 3],
  ["Grains & starches", "Oatmeal, cooked with water", 1, "cup", 166, 5.9, 28.1, 3.6],
  ["Grains & starches", "Whole wheat bread", 1, "slice", 81, 4, 13.8, 1.1],
  ["Grains & starches", "White bread", 1, "slice", 77, 2.6, 14.3, 1],
  ["Grains & starches", "Bagel, plain", 1, "piece", 270, 10.6, 52.6, 1.6],
  ["Grains & starches", "English muffin", 1, "piece", 134, 4.4, 26.2, 1],
  ["Grains & starches", "Flour tortilla, 8 inch", 1, "piece", 144, 3.8, 24.4, 3.6],
  ["Grains & starches", "Corn tortilla, 6 inch", 1, "piece", 52, 1.4, 10.7, 0.7],
  ["Grains & starches", "Potato, baked with skin", 1, "piece", 161, 4.3, 36.6, 0.2, "1 medium"],
  ["Grains & starches", "Sweet potato, baked", 1, "piece", 103, 2.3, 23.6, 0.2, "1 medium"],
  ["Grains & starches", "Popcorn, air-popped", 3, "cup", 93, 3, 18.6, 1.1],

  // Fruit
  ["Fruit", "Banana", 1, "piece", 105, 1.3, 27, 0.4, "1 medium"],
  ["Fruit", "Apple", 1, "piece", 95, 0.5, 25.1, 0.3, "1 medium"],
  ["Fruit", "Orange", 1, "piece", 62, 1.2, 15.4, 0.2, "1 medium"],
  ["Fruit", "Clementine", 1, "piece", 35, 0.6, 8.9, 0.1],
  ["Fruit", "Strawberries", 1, "cup", 49, 1, 11.7, 0.5],
  ["Fruit", "Blueberries", 1, "cup", 84, 1.1, 21.4, 0.5],
  ["Fruit", "Raspberries", 1, "cup", 64, 1.5, 14.7, 0.8],
  ["Fruit", "Grapes", 1, "cup", 104, 1.1, 27.3, 0.2],
  ["Fruit", "Watermelon", 1, "cup", 46, 0.9, 11.5, 0.2],
  ["Fruit", "Pineapple", 1, "cup", 82, 0.9, 21.6, 0.2],
  ["Fruit", "Mango", 1, "cup", 99, 1.4, 24.7, 0.6],
  ["Fruit", "Avocado", 0.5, "piece", 160, 2, 8.5, 14.7, "Half of a medium avocado"],
  ["Fruit", "Raisins", 1, "box", 129, 1.3, 34.1, 0.2, "Small 1.5 oz box"],

  // Vegetables
  ["Vegetables", "Broccoli, cooked", 1, "cup", 55, 3.7, 11.2, 0.6],
  ["Vegetables", "Spinach, raw", 1, "cup", 7, 0.9, 1.1, 0.1],
  ["Vegetables", "Romaine lettuce", 2, "cup", 16, 1.2, 3.1, 0.3],
  ["Vegetables", "Carrot", 1, "piece", 25, 0.6, 5.8, 0.1, "1 medium"],
  ["Vegetables", "Cucumber, sliced", 1, "cup", 16, 0.7, 3.8, 0.1],
  ["Vegetables", "Bell pepper", 1, "piece", 31, 1.2, 7.2, 0.4, "1 medium"],
  ["Vegetables", "Green beans, cooked", 1, "cup", 44, 2.4, 9.9, 0.4],
  ["Vegetables", "Corn, cooked", 1, "cup", 143, 5.1, 31.3, 2.2],
  ["Vegetables", "Tomato", 1, "piece", 22, 1.1, 4.8, 0.2, "1 medium"],
  ["Vegetables", "Cauliflower, cooked", 1, "cup", 29, 2.3, 5.1, 0.6],
  ["Vegetables", "Zucchini, cooked", 1, "cup", 27, 2, 4.9, 0.6],
  ["Vegetables", "Asparagus, cooked", 1, "cup", 40, 4.3, 7.4, 0.4],
  ["Vegetables", "Mushrooms, raw", 1, "cup", 15, 2.2, 2.3, 0.2],
  ["Vegetables", "Green peas, cooked", 0.5, "cup", 67, 4.3, 12.5, 0.2],
  ["Vegetables", "Brussels sprouts, cooked", 1, "cup", 56, 4, 11.1, 0.8],
  ["Vegetables", "Onion, chopped", 0.5, "cup", 32, 0.9, 7.5, 0.1],

  // Fats, nuts & extras
  ["Fats, nuts & extras", "Olive oil", 1, "tbsp", 119, 0, 0, 13.5],
  ["Fats, nuts & extras", "Butter", 1, "tbsp", 102, 0.1, 0, 11.5],
  ["Fats, nuts & extras", "Peanut butter", 2, "tbsp", 188, 8, 6.3, 16.1],
  ["Fats, nuts & extras", "Almond butter", 1, "tbsp", 98, 3.4, 3, 8.9],
  ["Fats, nuts & extras", "Almonds", 1, "oz", 164, 6, 6.1, 14.2, "About 23 almonds"],
  ["Fats, nuts & extras", "Walnuts", 1, "oz", 185, 4.3, 3.9, 18.5],
  ["Fats, nuts & extras", "Cashews", 1, "oz", 157, 5.2, 8.6, 12.4],
  ["Fats, nuts & extras", "Peanuts, dry roasted", 1, "oz", 166, 6.7, 6.1, 14.1],
  ["Fats, nuts & extras", "Chia seeds", 1, "tbsp", 58, 2, 5, 3.7],
  ["Fats, nuts & extras", "Mayonnaise", 1, "tbsp", 94, 0.1, 0.1, 10.3],
  ["Fats, nuts & extras", "Ranch dressing", 2, "tbsp", 129, 0.4, 1.8, 13.4],
  ["Fats, nuts & extras", "Honey", 1, "tbsp", 64, 0.1, 17.3, 0],
  ["Fats, nuts & extras", "Maple syrup", 1, "tbsp", 52, 0, 13.4, 0],
  ["Fats, nuts & extras", "Sugar", 1, "tsp", 16, 0, 4.2, 0],
  ["Fats, nuts & extras", "Ketchup", 1, "tbsp", 17, 0.2, 4.5, 0],
  ["Fats, nuts & extras", "Salsa", 2, "tbsp", 10, 0.5, 2.1, 0.1],

  // Snacks & treats
  ["Snacks & treats", "Pretzels", 1, "oz", 108, 2.9, 22.5, 0.8],
  ["Snacks & treats", "Tortilla chips", 1, "oz", 140, 2, 18.6, 6.6],
  ["Snacks & treats", "Potato chips", 1, "oz", 152, 1.8, 15, 9.8],
  ["Snacks & treats", "Dark chocolate, 70 to 85%", 1, "oz", 170, 2.2, 13, 12.1],
  ["Snacks & treats", "Vanilla ice cream", 0.5, "cup", 137, 2.3, 15.6, 7.3],
  ["Snacks & treats", "Cheese pizza", 1, "slice", 285, 12.2, 35.7, 10.4, "1 slice of a 14 inch pizza"],
  ["Snacks & treats", "Granola bar, chewy", 1, "bar", 100, 1.5, 18, 3, "Typical; check your wrapper"],

  // Drinks
  ["Drinks", "Coffee, black", 1, "cup", 2, 0.3, 0, 0],
  ["Drinks", "Orange juice", 1, "cup", 112, 1.7, 25.8, 0.5],
  ["Drinks", "Soda, regular", 12, "fl oz", 140, 0, 39, 0, "One can"],
  ["Drinks", "Beer, regular", 12, "fl oz", 153, 1.6, 12.6, 0, "Alcohol adds its own calories (7 per gram), so calories are higher than the macros add up to"],
  ["Drinks", "Wine, red", 5, "fl oz", 125, 0.1, 3.8, 0, "Alcohol adds its own calories (7 per gram), so calories are higher than the macros add up to"],
];

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const FOOD_CATALOG: CatalogFood[] = ROWS.map(([category, name, servingAmount, servingUnit, calories, protein, carbs, fat, note]) => ({
  id: `cat_${slug(name)}`,
  category,
  name,
  servingAmount,
  servingUnit,
  calories,
  protein,
  carbs,
  fat,
  note,
}));

export const CATALOG_NAMES = new Set(FOOD_CATALOG.map((f) => f.name.toLowerCase()));

export function isCatalogId(id: string): boolean {
  return id.startsWith("cat_");
}

/** A display-only Food for pickers; it gets a real id when it's saved to My Foods. */
export function catalogAsFood(item: CatalogFood, userId: string): Food {
  return {
    id: item.id,
    userId,
    name: item.name,
    servingAmount: item.servingAmount,
    servingUnit: item.servingUnit,
    calories: item.calories,
    protein: item.protein,
    carbs: item.carbs,
    fat: item.fat,
    caloriesManual: true,
    createdAt: "",
    updatedAt: "",
  };
}

export function searchCatalog(query: string, limit = 20): CatalogFood[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return FOOD_CATALOG.filter((f) => {
    const hay = `${f.name} ${f.category}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  })
    .sort((a, b) => Number(b.name.toLowerCase().startsWith(words[0])) - Number(a.name.toLowerCase().startsWith(words[0])))
    .slice(0, limit);
}
