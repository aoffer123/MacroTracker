"use client";

import { useId } from "react";
import { Trash2 } from "lucide-react";
import type { ID, ISODate, MealType } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { Sheet } from "@/components/ui/Sheet";
import { useAppData } from "@/state/AppDataProvider";
import { useUI } from "@/state/UIProvider";
import { writeFlag } from "@/lib/flags";
import { FoodFormFields, useFoodForm, type FoodFormPrefill } from "./FoodForm";

interface Props {
  foodId?: ID;
  prefillName?: string;
  prefill?: FoodFormPrefill;
  /** Shows a "check it against the package" note for scanned foods. */
  source?: "barcode";
  /** When set, jump straight into logging the new food afterwards. */
  then?: { date: ISODate; mealType?: MealType };
}

export function FoodFormSheet({ foodId, prefillName, prefill, source, then }: Props) {
  const { foodsById, saveFood, deleteFood } = useAppData();
  const { closeSheet, openSheet, showToast } = useUI();
  const existing = foodId ? foodsById.get(foodId) : undefined;
  const { user } = useAppData();
  const form = useFoodForm(existing, { ...prefill, ...(prefillName ? { name: prefillName } : {}) });
  const formId = useId();

  const save = async () => {
    const input = form.submit();
    if (!input) return;
    const food = await saveFood(input, existing?.id);
    if (!existing && user) writeFlag(user.id, "create");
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
      {source === "barcode" && (
        <p className="mb-4 rounded-2xl bg-carbs-soft px-4 py-3 text-[13.5px]">
          <span className="font-semibold">Found it!</span> These numbers come from Open Food Facts, a free database anyone can add to. Give them a quick check against the package label before saving.
        </p>
      )}
      <FoodFormFields form={form} formId={formId} onSubmit={save} />
    </Sheet>
  );
}
