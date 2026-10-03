"use client";

import { useId } from "react";
import { Trash2 } from "lucide-react";
import type { ID, ISODate, MealType } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { Sheet } from "@/components/ui/Sheet";
import { useAppData } from "@/state/AppDataProvider";
import { useUI } from "@/state/UIProvider";
import { FoodFormFields, useFoodForm } from "./FoodForm";

interface Props {
  foodId?: ID;
  prefillName?: string;
  /** When set, jump straight into logging the new food afterwards. */
  then?: { date: ISODate; mealType?: MealType };
}

export function FoodFormSheet({ foodId, prefillName, then }: Props) {
  const { foodsById, saveFood, deleteFood } = useAppData();
  const { closeSheet, openSheet, showToast } = useUI();
  const existing = foodId ? foodsById.get(foodId) : undefined;
  const form = useFoodForm(existing, prefillName);
  const formId = useId();

  const save = async () => {
    const input = form.submit();
    if (!input) return;
    const food = await saveFood(input, existing?.id);
    if (then) {
      openSheet({ kind: "addFood", date: then.date, mealType: then.mealType, foodId: food.id });
      return;
    }
    closeSheet();
    showToast(existing ? "Food updated" : `${food.name} saved to My Foods`);
  };

  return (
    <Sheet
      open
      tall
      title={existing ? "Edit Food" : "Create Food"}
      subtitle={existing ? "Past diary days keep their original values" : "Saved to My Foods for next time"}
      onClose={closeSheet}
      footer={
        <div className="flex gap-2">
          {existing && (
            <ConfirmButton
              size="lg"
              aria-label="Delete food"
              confirmLabel="Delete?"
              onConfirm={async () => {
                await deleteFood(existing.id);
                closeSheet();
                showToast(`${existing.name} deleted`);
              }}
            >
              <Trash2 className="size-5" aria-hidden />
            </ConfirmButton>
          )}
          <Button size="lg" block type="submit" form={formId}>
            {existing ? "Save Changes" : then ? "Save & Continue" : "Save Food"}
          </Button>
        </div>
      }
    >
      <FoodFormFields form={form} formId={formId} onSubmit={save} />
    </Sheet>
  );
}
