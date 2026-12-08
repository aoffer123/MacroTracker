"use client";

import { useState } from "react";
import { BookmarkSimpleIcon, PlusIcon } from "@phosphor-icons/react";
import { relativeDayLabel } from "@/lib/date";
import { MEAL_LABELS, suggestMealType, mealServings } from "@/lib/meals";
import { formatGrams } from "@/lib/nutrition";
import { parseNumber } from "@/lib/validation";
import type { ID, ISODate, Meal, MealType } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { NumberField } from "@/components/ui/Field";
import { Segmented } from "@/components/ui/Segmented";
import { Sheet } from "@/components/ui/Sheet";
import { MEAL_OPTIONS } from "@/components/foods/AddFoodSheet";
import { NutritionPreview } from "@/components/foods/NutritionPreview";
import { useAppData } from "@/state/AppDataProvider";
import { useUI } from "@/state/UIProvider";
import { MealCard } from "./MealCard";
import { useResolvedMeal } from "./useResolvedMeal";

/** Choose a saved meal, then choose how many servings to log. */
export function AddMealSheet({
  date,
  initialMealType,
  mealId,
}: {
  date: ISODate;
  initialMealType?: MealType;
  mealId?: ID;
}) {
  const { meals, foodsById, logMeal, removeEntries } = useAppData();
  const { closeSheet, openSheet, showToast } = useUI();
  const [mealType, setMealType] = useState<MealType>(initialMealType ?? suggestMealType());
  const [selectedMealId, setSelectedMealId] = useState<ID | null>(mealId ?? null);
  const [servingsText, setServingsText] = useState("1");
  const [saving, setSaving] = useState(false);

  const focused = selectedMealId ? meals.find((m) => m.id === selectedMealId) : undefined;
  const servingsToLog = parseNumber(servingsText);
  const validServings = servingsToLog !== null && servingsToLog > 0 && servingsToLog <= 1000;
  // Never calculate a portion from invalid input while the user is typing.
  const { portionTotals } = useResolvedMeal(focused, foodsById, validServings ? servingsToLog : 1);

  const choose = (meal: Meal) => {
    setSelectedMealId(meal.id);
    setServingsText("1");
  };

  const add = async () => {
    if (!focused || !validServings || saving) return;
    setSaving(true);
    try {
      const created = await logMeal({ meal: focused, date, mealType, servingsToLog: servingsToLog! });
      closeSheet();
      showToast(`Added ${formatGrams(servingsToLog!)} ${servingsToLog === 1 ? "serving" : "servings"} of ${focused.name}`, {
        label: "Undo",
        onClick: () => void removeEntries(created.map((entry) => entry.id)),
      });
    } catch {
      // The provider already reports persistence errors; leave the sheet open.
    } finally {
      setSaving(false);
    }
  };

  const sorted = [...meals].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <Sheet
      open
      tall={!focused}
      title={focused ? focused.name : "Log to Diary"}
      subtitle={`${MEAL_LABELS[mealType]} · ${relativeDayLabel(date)}`}
      onClose={closeSheet}
      onBack={focused ? () => setSelectedMealId(null) : undefined}
      footer={focused ? (
        <Button size="lg" block onClick={() => void add()} disabled={saving || !validServings}>
          {saving ? "Adding..." : `Add to ${MEAL_LABELS[mealType]}`}
        </Button>
      ) : undefined}
    >
      <div className="grid gap-4">
        {!focused && (
          <Segmented
            label="Log type"
            value="meals"
            options={[{ value: "foods", label: "Foods" }, { value: "meals", label: "Saved Meals" }]}
            onChange={(value) => {
              if (value === "foods") openSheet({ kind: "addFood", date, mealType });
            }}
          />
        )}
        <Segmented label="Meal" value={mealType} options={MEAL_OPTIONS} onChange={setMealType} />

        {focused ? (
          <>
            <ul><MealCard meal={focused} showItems /></ul>
            <div className="rounded-3xl bg-surface p-4 shadow-card">
              <NumberField
                label="How many servings did you eat?"
                value={servingsText}
                onValueChange={setServingsText}
                error={!validServings ? "Enter a number greater than 0, up to 1000." : undefined}
                hint={`This saved meal makes ${mealServings(focused)} ${mealServings(focused) === 1 ? "serving" : "servings"}. Half a serving is 0.5.`}
                className="max-w-28"
              />
              {validServings && (
                <div className="mt-4 border-t border-line pt-3">
                  <NutritionPreview n={portionTotals} className="!bg-transparent !p-0 !shadow-none" />
                </div>
              )}
            </div>
          </>
        ) : sorted.length ? (
          <>
            <ul className="grid gap-2.5">
              {sorted.map((meal) => (
                <MealCard
                  key={meal.id}
                  meal={meal}
                  action={
                    <Button
                      size="sm"
                      variant="soft"
                      onClick={() => choose(meal)}
                      aria-label={`Choose ${meal.name} to log`}
                      icon={<PlusIcon size={16} weight="bold" aria-hidden="true" />}
                    >Choose</Button>
                  }
                />
              ))}
            </ul>
            <Button variant="ghost" onClick={() => openSheet({ kind: "mealForm" })} icon={<PlusIcon size={16} weight="bold" aria-hidden="true" />}>
              Create Saved Meal
            </Button>
          </>
        ) : (
          <div className="rounded-3xl bg-surface shadow-card">
            <EmptyState
              icon={<BookmarkSimpleIcon size={20} weight="duotone" />}
              title="No saved meals yet"
              description="Bundle foods you eat together, then choose how many servings to log."
              action={
                <Button variant="soft" onClick={() => openSheet({ kind: "mealForm" })} icon={<PlusIcon size={16} weight="bold" aria-hidden="true" />}>
                  Create Saved Meal
                </Button>
              }
            />
          </div>
        )}
      </div>
    </Sheet>
  );
}
