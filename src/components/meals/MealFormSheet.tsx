"use client";

import { useId, useState } from "react";
import { CopyPlus, Plus, Trash2, X } from "lucide-react";
import { resolveMealItem, snapshotFood } from "@/lib/diary";
import { calculateMealTotals, formatCalories, scaleNutritionByQuantity } from "@/lib/nutrition";
import type { Food, FoodSnapshot, ID } from "@/lib/types";
import { compatibleUnits, formatAmount, UNIT_OPTIONS } from "@/lib/units";
import { parseNumber, validateQuantity } from "@/lib/validation";
import { Button, IconButton } from "@/components/ui/Button";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { NumberField, SelectField, TextField } from "@/components/ui/Field";
import { Sheet } from "@/components/ui/Sheet";
import { cn } from "@/components/ui/cn";
import { FoodPicker } from "@/components/foods/FoodPicker";
import { FoodFormFields, useFoodForm } from "@/components/foods/FoodForm";
import { NutritionPreview } from "@/components/foods/NutritionPreview";
import { useAppData } from "@/state/AppDataProvider";
import { useUI } from "@/state/UIProvider";

interface DraftItem {
  key: string;
  foodId: ID | null;
  food: FoodSnapshot;
  quantity: string;
  unit: string;
}

const unitShort = (u: string) => UNIT_OPTIONS.find((o) => o.value === u)?.short ?? u;

let draftKey = 0;
const nextKey = () => `d${++draftKey}`;

/** Create or edit a reusable meal made of several foods. */
export function MealFormSheet({ mealId }: { mealId?: ID }) {
  const { meals, foods, foodsById, recentFoods, saveMeal, deleteMeal, duplicateMeal, ensureSavedFood } = useAppData();
  const { closeSheet, openSheet, showToast } = useUI();
  const existing = mealId ? meals.find((m) => m.id === mealId) : undefined;

  const [name, setName] = useState(existing?.name ?? "");
  const [items, setItems] = useState<DraftItem[]>(() =>
    (existing?.items ?? []).map((raw) => {
      const i = resolveMealItem(raw, foodsById);
      return { key: nextKey(), foodId: i.foodId, food: i.food, quantity: formatAmount(i.quantity), unit: i.unit };
    }),
  );
  const [picking, setPicking] = useState(false);
  const [creating, setCreating] = useState<{ prefill?: string } | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const parsed = items.map((i) => ({ ...i, q: parseNumber(i.quantity) }));
  const totals = calculateMealTotals(parsed.map((i) => ({ id: i.key, foodId: i.foodId, food: i.food, quantity: i.q && i.q > 0 ? i.q : 0, unit: i.unit })));

  const nameError = submitted && !name.trim() ? "Give this meal a name." : undefined;
  const itemsError = submitted && items.length === 0 ? "Add at least one food." : undefined;
  const itemError = (i: DraftItem) => (submitted ? validateQuantity(i.quantity) : undefined);

  const update = (key: string, patch: Partial<DraftItem>) => setItems((list) => list.map((i) => (i.key === key ? { ...i, ...patch } : i)));

  const addFood = async (picked: Food) => {
    const food = await ensureSavedFood(picked);
    setItems((list) => [...list, { key: nextKey(), foodId: food.id, food: snapshotFood(food), quantity: formatAmount(food.servingAmount), unit: food.servingUnit }]);
    setPicking(false);
  };

  const save = async () => {
    setSubmitted(true);
    if (!name.trim() || !items.length || items.some((i) => validateQuantity(i.quantity))) return;
    await saveMeal(
      { name, items: items.map((i) => ({ foodId: i.foodId, food: i.food, quantity: parseNumber(i.quantity)!, unit: i.unit })) },
      existing?.id,
    );
    closeSheet();
    showToast(existing ? "Meal updated" : `${name.trim()} saved`);
  };

  if (creating) {
    return <InlineCreateFood prefill={creating.prefill} onBack={() => setCreating(null)} onClose={closeSheet} onCreated={(f) => { setCreating(null); void addFood(f); }} />;
  }

  if (picking) {
    return (
      <Sheet open tall title="Add to Meal" subtitle={name || "New meal"} onClose={closeSheet} onBack={() => setPicking(false)}>
        <FoodPicker foods={foods} recent={recentFoods} onSelect={(f) => void addFood(f)} selectLabel="Add" onCreate={(prefill) => setCreating({ prefill })} />
      </Sheet>
    );
  }

  return (
    <Sheet
      open
      tall
      title={existing ? "Edit Meal" : "Create Meal"}
      onClose={closeSheet}
      footer={
        <div className="flex gap-2">
          {existing && (
            <>
              <ConfirmButton
                size="lg"
                aria-label="Delete meal"
                confirmLabel="Delete?"
                onConfirm={async () => {
                  await deleteMeal(existing.id);
                  closeSheet();
                  showToast(`${existing.name} deleted`);
                }}
              >
                <Trash2 className="size-5" aria-hidden />
              </ConfirmButton>
              <Button
                variant="secondary"
                size="lg"
                aria-label="Duplicate meal"
                title="Duplicate"
                onClick={async () => {
                  const copy = await duplicateMeal(existing.id);
                  if (copy) {
                    openSheet({ kind: "mealForm", mealId: copy.id });
                    showToast("Meal duplicated");
                  }
                }}
              >
                <CopyPlus className="size-5" aria-hidden />
              </Button>
            </>
          )}
          <Button size="lg" block onClick={save}>
            {existing ? "Save Changes" : "Save Meal"}
          </Button>
        </div>
      }
    >
      <div className="grid gap-4">
        <TextField label="Meal name" placeholder="e.g. Breakfast Bowl" value={name} onValueChange={setName} error={nameError} autoCapitalize="words" data-autofocus={existing ? undefined : ""} />

        <section aria-labelledby="meal-items">
          <div className="mb-1.5 flex items-center justify-between">
            <h3 id="meal-items" className="text-sm font-medium">
              Foods in this meal
            </h3>
            <span className="text-[12px] text-muted">{items.length} item{items.length === 1 ? "" : "s"}</span>
          </div>

          {items.length > 0 && (
            <ul className="divide-y divide-line overflow-hidden rounded-3xl bg-surface shadow-card">
              {items.map((i) => {
                const q = parseNumber(i.quantity);
                const n = scaleNutritionByQuantity(i.food, q && q > 0 ? q : 0, i.unit);
                const units = compatibleUnits(i.food.servingUnit);
                const err = itemError(i);
                return (
                  <li key={i.key} className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <p className="min-w-0 flex-1 truncate text-[15px] font-medium">{i.food.name}</p>
                      <span className="tabular text-[14px] font-semibold">{formatCalories(n.calories)} cal</span>
                      <IconButton label={`Remove ${i.food.name}`} className="-mr-2 size-10" onClick={() => setItems((list) => list.filter((x) => x.key !== i.key))}>
                        <X className="size-4" />
                      </IconButton>
                    </div>
                    <div className="mt-1.5 grid grid-cols-[1fr_7rem] items-start gap-2">
                      <NumberField
                        label={`Quantity of ${i.food.name}`}
                        hideLabel
                        value={i.quantity}
                        onValueChange={(v) => update(i.key, { quantity: v })}
                        onFocus={(e) => e.currentTarget.select()}
                        error={err}
                        className="h-11"
                      />
                      {units.length > 1 ? (
                        <SelectField
                          label={`Unit for ${i.food.name}`}
                          hideLabel
                          value={i.unit}
                          onValueChange={(v) => update(i.key, { unit: v })}
                          options={units.map((u) => ({ value: u, label: unitShort(u) }))}
                          className="h-11"
                        />
                      ) : (
                        <span className="flex h-11 items-center rounded-2xl bg-line/50 px-4 text-[15px] text-muted">{unitShort(i.unit)}</span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <button
            type="button"
            onClick={() => setPicking(true)}
            className={cn(
              "mt-2.5 flex w-full items-center justify-center gap-2 rounded-3xl border border-dashed py-3.5 font-semibold focus-visible:outline-2 focus-visible:outline-brand-500",
              itemsError ? "border-danger text-danger" : "border-brand-200 bg-brand-50/60 text-brand-700 hover:bg-brand-50",
            )}
          >
            <Plus className="size-4" aria-hidden /> Add a food
          </button>
          {itemsError && (
            <p role="alert" className="mt-1.5 text-[13px] font-medium text-danger">
              {itemsError}
            </p>
          )}
        </section>

        {items.length > 0 && <NutritionPreview n={totals} title="Meal total" />}
      </div>
    </Sheet>
  );
}

/** Create a food without leaving the meal builder (keeps the draft intact). */
function InlineCreateFood({ prefill, onBack, onClose, onCreated }: { prefill?: string; onBack: () => void; onClose: () => void; onCreated: (f: Food) => void }) {
  const { saveFood } = useAppData();
  const form = useFoodForm(undefined, prefill ? { name: prefill } : undefined);
  const formId = useId();
  const save = async () => {
    const input = form.submit();
    if (!input) return;
    onCreated(await saveFood(input));
  };
  return (
    <Sheet
      open
      tall
      title="Create Food"
      subtitle="Saved to My Foods and added to this meal"
      onClose={onClose}
      onBack={onBack}
      footer={
        <Button size="lg" block type="submit" form={formId}>
          Save & Add to Meal
        </Button>
      }
    >
      <FoodFormFields form={form} formId={formId} onSubmit={save} />
    </Sheet>
  );
}
