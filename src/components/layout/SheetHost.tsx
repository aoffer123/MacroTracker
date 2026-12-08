"use client";

import { AddFoodSheet } from "@/components/foods/AddFoodSheet";
import { FoodFormSheet } from "@/components/foods/FoodFormSheet";
import { AddMealSheet } from "@/components/meals/AddMealSheet";
import { MealFormSheet } from "@/components/meals/MealFormSheet";
import { EditEntrySheet } from "@/components/diary/EditEntrySheet";
import { EditLoggedMealSheet } from "@/components/diary/EditLoggedMealSheet";
import { CopySheet } from "@/components/diary/CopySheet";
import { BarcodeSheet } from "@/components/foods/BarcodeSheet";
import { useUI } from "@/state/UIProvider";

/** Renders whichever sheet is open. Keyed so each open starts fresh. */
export function SheetHost() {
  const { sheet } = useUI();
  if (!sheet) return null;
  const key = JSON.stringify(sheet);
  switch (sheet.kind) {
    case "addFood":
      return <AddFoodSheet key={key} date={sheet.date} initialMealType={sheet.mealType} initialFoodId={sheet.foodId} />;
    case "foodForm":
      return <FoodFormSheet key={key} foodId={sheet.foodId} prefillName={sheet.prefillName} prefill={sheet.prefill} source={sheet.source} then={sheet.then} />;
    case "scan":
      return <BarcodeSheet key={key} then={sheet.then} />;
    case "addMeal":
      return <AddMealSheet key={key} date={sheet.date} initialMealType={sheet.mealType} mealId={sheet.mealId} />;
    case "mealForm":
      return <MealFormSheet key={key} mealId={sheet.mealId} />;
    case "editEntry":
      return <EditEntrySheet key={key} entryId={sheet.entryId} />;
    case "editLoggedMeal":
      return <EditLoggedMealSheet key={key} groupId={sheet.groupId} />;
    case "copy":
      return <CopySheet key={key} date={sheet.date} mealType={sheet.mealType} />;
  }
}
