"use client";

import { useState } from "react";
import { relativeDayLabel } from "@/lib/date";
import { MEAL_LABELS, suggestMealType } from "@/lib/meals";
import type { ID, ISODate, Meal, MealType } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Segmented } from "@/components/ui/Segmented";
import { Sheet } from "@/components/ui/Sheet";
import { MEAL_OPTIONS } from "@/components/foods/AddFoodSheet";
import { NutritionPreview } from "@/components/foods/NutritionPreview";
import { useAppData } from "@/state/AppDataProvider";
import { useUI } from "@/state/UIProvider";
import { MealCard } from "./MealCard";
import { useResolvedMeal } from "./useResolvedMeal";
import { BookmarkSimpleIcon, PlusIcon } from "@phosphor-icons/react";

/** Log a whole saved meal with one tap. */
export function AddMealSheet({
  date,
  initialMealType,
  mealId,
}: {
  date: ISODate;
  initialMealType?: MealType;
  mealId?: ID;
}) {
  const { meals, foodsById, logMeal, removeEntry } = useAppData();
  const { closeSheet, openSheet, showToast } = useUI();
  const [mealType, setMealType] = useState<MealType>(
    initialMealType ?? suggestMealType(),
  );
  const focused = mealId ? meals.find((m) => m.id === mealId) : undefined;
  const { totals } = useResolvedMeal(focused, foodsById);

  const add = async (meal: Meal) => {
    const created = await logMeal({ meal, date, mealType });
    closeSheet();
    showToast(`Added ${meal.name} to ${MEAL_LABELS[mealType]}`, {
      label: "Undo",
      onClick: () => created.forEach((e) => removeEntry(e.id)),
    });
  };

  const sorted = [...meals].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <Sheet
      open
      tall={!focused}
      title={focused ? focused.name : "Log to Diary"}
      subtitle={`${MEAL_LABELS[mealType]} · ${relativeDayLabel(date)}`}
      onClose={closeSheet}
      footer={
        focused ? (
          <Button size="lg" block onClick={() => add(focused)}>
            Add to {MEAL_LABELS[mealType]}
          </Button>
        ) : undefined
      }
    >
      <div className="grid gap-4">
        {!focused && (
          <Segmented
            label="Log type"
            value="meals"
            options={[
              { value: "foods", label: "Foods" },
              { value: "meals", label: "Saved Meals" },
            ]}
            onChange={(value) => {
              if (value === "foods") {
                openSheet({
                  kind: "addFood",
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

        {focused ? (
          <>
            <ul>
              <MealCard meal={focused} showItems />
            </ul>
            <NutritionPreview n={totals} />
          </>
        ) : sorted.length ? (
          <>
            <ul className="grid gap-2.5">
              {sorted.map((m) => (
                <MealCard
                  key={m.id}
                  meal={m}
                  action={
                    <Button
                      size="sm"
                      variant="soft"
                      onClick={() => add(m)}
                      aria-label={`Add ${m.name} to ${MEAL_LABELS[mealType]}`}
                      icon={
                        <PlusIcon size={16} weight="bold" aria-hidden="true" />
                      }
                    >
                      Add
                    </Button>
                  }
                />
              ))}
            </ul>
            <Button
              variant="ghost"
              onClick={() => openSheet({ kind: "mealForm" })}
              icon={<PlusIcon size={16} weight="bold" aria-hidden="true" />}
            >
              Create Saved Meal
            </Button>
          </>
        ) : (
          <div className="rounded-3xl bg-surface shadow-card">
            <EmptyState
              icon={<BookmarkSimpleIcon size={20} weight="duotone" />}
              title="No saved meals yet"
              description="Bundle foods you eat together, like a breakfast bowl, and log them in one tap."
              action={
                <Button
                  variant="soft"
                  onClick={() => openSheet({ kind: "mealForm" })}
                  icon={<PlusIcon size={16} weight="bold" aria-hidden="true" />}
                >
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
