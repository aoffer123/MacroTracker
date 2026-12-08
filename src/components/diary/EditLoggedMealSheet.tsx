"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { calculateMealTotals, formatGrams } from "@/lib/nutrition";
import { resizeLoggedMeal } from "@/lib/diary";
import type { ID, MealType } from "@/lib/types";
import { parseNumber } from "@/lib/validation";
import { Button } from "@/components/ui/Button";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { NumberField } from "@/components/ui/Field";
import { Segmented } from "@/components/ui/Segmented";
import { Sheet } from "@/components/ui/Sheet";
import { MEAL_OPTIONS } from "@/components/foods/AddFoodSheet";
import { NutritionPreview } from "@/components/foods/NutritionPreview";
import { useAppData } from "@/state/AppDataProvider";
import { useUI } from "@/state/UIProvider";

/** Adjust all logged ingredient quantities together, or remove the whole logged meal. */
export function EditLoggedMealSheet({ groupId }: { groupId: ID }) {
  const { entries, updateLoggedMeal, removeLoggedMeal, restoreEntries } = useAppData();
  const { closeSheet, showToast } = useUI();
  const grouped = entries.filter((entry) => entry.mealGroup?.id === groupId);
  const first = grouped[0];
  const group = first?.mealGroup;
  const [servingsText, setServingsText] = useState(() => String(group?.servings ?? 1));
  const [mealType, setMealType] = useState<MealType>(() => first?.mealType ?? "lunch");
  const [saving, setSaving] = useState(false);

  if (!first || !group) return null;

  const servings = parseNumber(servingsText);
  const valid = servings !== null && servings > 0 && servings <= 1000;
  const preview = calculateMealTotals(valid ? resizeLoggedMeal(grouped, servings, mealType) : grouped);

  const save = async () => {
    if (!valid || saving) return;
    setSaving(true);
    try {
      await updateLoggedMeal(groupId, servings, mealType);
      closeSheet();
      showToast(`Updated ${group.name}`);
    } catch {
      // Provider already reports errors.
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const originals = await removeLoggedMeal(groupId);
      closeSheet();
      showToast(`Removed ${group.name}`, { label: "Undo", onClick: () => void restoreEntries(originals) });
    } catch {
      // Provider already reports errors.
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      open
      title={group.name}
      subtitle={`Logged meal · ${grouped.length} ${grouped.length === 1 ? "ingredient" : "ingredients"}`}
      onClose={closeSheet}
      footer={
        <div className="flex gap-2">
          <ConfirmButton size="lg" onConfirm={() => void remove()} confirmLabel="Confirm delete" disabled={saving} aria-label="Delete entire logged meal">
            <Trash2 className="size-5" aria-hidden />
          </ConfirmButton>
          <Button size="lg" block onClick={() => void save()} disabled={!valid || saving}>
            {saving ? "Saving..." : "Save changes"}
          </Button>
        </div>
      }
    >
      <div className="grid gap-4">
        <NumberField
          label="How many servings did you eat?"
          value={servingsText}
          onValueChange={setServingsText}
          error={!valid ? "Enter an amount greater than 0, up to 1000." : undefined}
          hint="Change this to scale every ingredient together. Half a serving is 0.5."
          className="max-w-28"
        />
        <div>
          <p className="mb-1.5 text-sm font-medium">Logged under</p>
          <Segmented label="Move saved meal to" value={mealType} options={MEAL_OPTIONS} onChange={setMealType} />
        </div>
        <NutritionPreview
          n={preview}
          title={valid ? `${formatGrams(servings)} ${servings === 1 ? "serving" : "servings"}` : "Current meal"}
        />
        <p className="text-xs text-muted">Expand the meal in your diary to view its ingredients. To change the amount eaten or move it to another meal section, edit this logged meal as a whole. This does not change your saved recipe.</p>
      </div>
    </Sheet>
  );
}
