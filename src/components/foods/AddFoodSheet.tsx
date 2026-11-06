"use client";

import { useState } from "react";
import { suggestMealType, MEAL_LABELS } from "@/lib/meals";
import { lastUsedQuantity } from "@/lib/diary";
import { relativeDayLabel } from "@/lib/date";
import { scaleNutritionByQuantity } from "@/lib/nutrition";
import {
  MEAL_TYPES,
  type Food,
  type ID,
  type ISODate,
  type MealType,
} from "@/lib/types";
import { formatAmount } from "@/lib/units";
import { parseNumber, validateQuantity } from "@/lib/validation";
import { Button } from "@/components/ui/Button";
import { Segmented } from "@/components/ui/Segmented";
import { Sheet } from "@/components/ui/Sheet";
import { useAppData } from "@/state/AppDataProvider";
import { isCatalogId } from "@/lib/foodCatalog";
import { useUI } from "@/state/UIProvider";
import { FoodPicker } from "./FoodPicker";
import { NutritionPreview } from "./NutritionPreview";
import { QuantityEditor } from "./QuantityEditor";

export const MEAL_OPTIONS = MEAL_TYPES.map((m) => ({
  value: m,
  label: MEAL_LABELS[m],
}));

interface Props {
  date: ISODate;
  initialMealType?: MealType;
  initialFoodId?: ID;
}

/**
 * The fast path: choose meal → search/pick (or create) → quantity with live
 * preview → Add.
 */
export function AddFoodSheet({ date, initialMealType, initialFoodId }: Props) {
  const {
    foods,
    foodsById,
    recentFoods,
    entries,
    logFood,
    removeEntry,
    ensureSavedFood,
  } = useAppData();
  const { closeSheet, openSheet, showToast } = useUI();

  const [mealType, setMealType] = useState<MealType>(
    initialMealType ?? suggestMealType(),
  );
  const [food, setFood] = useState<Food | null>(() =>
    initialFoodId ? (foodsById.get(initialFoodId) ?? null) : null,
  );
  const [quantity, setQuantity] = useState(() =>
    food ? formatAmount(lastUsedQuantity(entries, food).quantity) : "",
  );
  const [unit, setUnit] = useState(() =>
    food ? lastUsedQuantity(entries, food).unit : "",
  );
  const [error, setError] = useState<string>();

  const choose = (f: Food) => {
    const last = lastUsedQuantity(entries, f);
    setFood(f);
    setQuantity(formatAmount(last.quantity));
    setUnit(last.unit);
    setError(undefined);
  };

  const add = async () => {
    if (!food) return;
    const err = validateQuantity(quantity);
    setError(err);
    if (err) return;
    const fromLibrary = isCatalogId(food.id);
    const saved = await ensureSavedFood(food);
    const entry = await logFood({
      food: saved,
      quantity: parseNumber(quantity)!,
      unit,
      date,
      mealType,
    });
    closeSheet();
    showToast(
      `Added ${food.name} to ${MEAL_LABELS[mealType]}${fromLibrary ? " and My Foods" : ""}`,
      { label: "Undo", onClick: () => removeEntry(entry.id) },
    );
  };

  const q = parseNumber(quantity);
  const preview = food
    ? scaleNutritionByQuantity(food, q && q > 0 ? q : 0, unit)
    : null;
  const dayLabel = relativeDayLabel(date);

  return (
    <Sheet
      open
      tall={!food}
      title={food ? food.name : "Log to Diary"}
      subtitle={`${MEAL_LABELS[mealType]} · ${dayLabel}`}
      onClose={closeSheet}
      onBack={food && !initialFoodId ? () => setFood(null) : undefined}
      footer={
        food ? (
          <Button size="lg" block onClick={add}>
            Add to {MEAL_LABELS[mealType]}
          </Button>
        ) : undefined
      }
    >
      <div className="grid gap-4">
        {!food && (
          <Segmented
            label="Log type"
            value="foods"
            options={[
              { value: "foods", label: "Foods" },
              { value: "meals", label: "Saved Meals" },
            ]}
            onChange={(value) => {
              if (value === "meals") {
                openSheet({
                  kind: "addMeal",
                  date,
                  mealType,
                });
              }
            }}
          />
        )}

        <Segmented
          label="Meal"
          value={mealType}
          options={MEAL_OPTIONS}
          onChange={setMealType}
        />

        {food && preview ? (
          <form
            className="grid gap-4"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              add();
            }}
          >
            <QuantityEditor
              food={food}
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
            <NutritionPreview n={preview} />
            <button type="submit" className="sr-only">
              Add
            </button>
          </form>
        ) : (
          <FoodPicker
            foods={foods}
            recent={recentFoods}
            onSelect={choose}
            selectLabel="Log"
            onCreate={(prefillName) =>
              openSheet({
                kind: "foodForm",
                prefillName,
                then: { date, mealType },
              })
            }
            onScan={() =>
              openSheet({
                kind: "scan",
                then: { date, mealType },
              })
            }
            onCreateMeal={() =>
              openSheet({
                kind: "mealForm",
              })
            }
          />
        )}
      </div>
    </Sheet>
  );
}
