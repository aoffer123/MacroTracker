"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { MEAL_LABELS } from "@/lib/meals";
import { relativeDayLabel } from "@/lib/date";
import { scaleNutritionByQuantity } from "@/lib/nutrition";
import type { ID, MealType } from "@/lib/types";
import { formatAmount } from "@/lib/units";
import { parseNumber, validateQuantity } from "@/lib/validation";
import { Button } from "@/components/ui/Button";
import { Segmented } from "@/components/ui/Segmented";
import { Sheet } from "@/components/ui/Sheet";
import { MEAL_OPTIONS } from "@/components/foods/AddFoodSheet";
import { NutritionPreview } from "@/components/foods/NutritionPreview";
import { QuantityEditor } from "@/components/foods/QuantityEditor";
import { useAppData } from "@/state/AppDataProvider";
import { useUI } from "@/state/UIProvider";

/** Change quantity/unit, move to another meal, or delete a logged item. */
export function EditEntrySheet({ entryId }: { entryId: ID }) {
  const { entries, editEntry, removeEntry, restoreEntries } = useAppData();
  const { closeSheet, showToast } = useUI();
  const entry = entries.find((e) => e.id === entryId);

  const [quantity, setQuantity] = useState(entry ? formatAmount(entry.quantity) : "");
  const [unit, setUnit] = useState(entry?.unit ?? "");
  const [mealType, setMealType] = useState<MealType>(entry?.mealType ?? "breakfast");
  const [error, setError] = useState<string>();

  if (!entry) return null;

  const save = async () => {
    const err = validateQuantity(quantity);
    setError(err);
    if (err) return;
    const moved = mealType !== entry.mealType;
    await editEntry(entry.id, { quantity: parseNumber(quantity)!, unit, mealType });
    closeSheet();
    showToast(moved ? `Moved to ${MEAL_LABELS[mealType]}` : "Entry updated");
  };

  const remove = async () => {
    const snapshot = entry;
    await removeEntry(entry.id);
    closeSheet();
    showToast(`Removed ${entry.food.name}`, { label: "Undo", onClick: () => restoreEntries([snapshot]) });
  };

  const q = parseNumber(quantity);
  const preview = scaleNutritionByQuantity(entry.food, q && q > 0 ? q : 0, unit);

  return (
    <Sheet
      open
      title={entry.food.name}
      subtitle={`${MEAL_LABELS[entry.mealType]} · ${relativeDayLabel(entry.date)}`}
      onClose={closeSheet}
      footer={
        <div className="flex gap-2">
          <Button variant="danger" size="lg" onClick={remove} aria-label="Delete entry">
            <Trash2 className="size-5" aria-hidden />
          </Button>
          <Button size="lg" block onClick={save}>
            Save
          </Button>
        </div>
      }
    >
      <form
        noValidate
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <QuantityEditor
          food={entry.food}
          quantity={quantity}
          unit={unit}
          error={error}
          autoFocus
          onQuantityChange={(v) => {
            setQuantity(v);
            if (error) setError(validateQuantity(v));
          }}
          onUnitChange={setUnit}
        />
        <NutritionPreview n={preview} title="Nutrition" />
        <div>
          <p className="mb-1.5 text-sm font-medium">Meal</p>
          <Segmented label="Move to meal" value={mealType} options={MEAL_OPTIONS} onChange={setMealType} />
        </div>
        <button type="submit" className="sr-only">
          Save
        </button>
      </form>
    </Sheet>
  );
}
