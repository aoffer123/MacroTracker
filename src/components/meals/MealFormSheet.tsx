"use client";

import { useId, useState } from "react";
import { CopyPlus, Minus, Plus, Trash2, X } from "lucide-react";
import { resolveMealItem, snapshotFood } from "@/lib/diary";
import { mealServings } from "@/lib/meals";
import {
  calculateMealTotals,
  formatCalories,
  formatGrams,
  scaleNutritionByQuantity,
} from "@/lib/nutrition";
import type { Food, FoodSnapshot, ID } from "@/lib/types";
import { compatibleUnits, UNIT_OPTIONS } from "@/lib/units";
import { parseNumber, validateQuantity } from "@/lib/validation";
import { Button, IconButton } from "@/components/ui/Button";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { TextField } from "@/components/ui/Field";
import { Sheet } from "@/components/ui/Sheet";
import { cn } from "@/components/ui/cn";
import { FoodPicker } from "@/components/foods/FoodPicker";
import { FoodFormFields, useFoodForm } from "@/components/foods/FoodForm";
import { useAppData } from "@/state/AppDataProvider";
import { useUI } from "@/state/UIProvider";

interface DraftItem {
  key: string;
  foodId: ID | null;
  food: FoodSnapshot;
  quantity: string;
  unit: string;
}

const unitShort = (u: string) =>
  UNIT_OPTIONS.find((o) => o.value === u)?.short ?? u;

let draftKey = 0;
const nextKey = () => `d${++draftKey}`;

/** Create or edit a reusable meal made of several foods. */
export function MealFormSheet({ mealId }: { mealId?: ID }) {
  const {
    meals,
    foods,
    foodsById,
    recentFoods,
    saveMeal,
    deleteMeal,
    duplicateMeal,
    ensureSavedFood,
  } = useAppData();
  const { closeSheet, openSheet, showToast } = useUI();
  const existing = mealId ? meals.find((m) => m.id === mealId) : undefined;

  const [name, setName] = useState(existing?.name ?? "");
  const [servings, setServings] = useState(
    String(existing ? mealServings(existing) : 1),
  );
  const [items, setItems] = useState<DraftItem[]>(() =>
    (existing?.items ?? []).map((raw) => {
      const i = resolveMealItem(raw, foodsById);
      return {
        key: nextKey(),
        foodId: i.foodId,
        food: i.food,
        quantity: String(i.quantity),
        unit: i.unit,
      };
    }),
  );
  const [picking, setPicking] = useState(false);
  const [creating, setCreating] = useState<{ prefill?: string } | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const parsed = items.map((i) => ({ ...i, q: parseNumber(i.quantity) }));
  const validItems = parsed.map((i) => ({
    id: i.key,
    foodId: i.foodId,
    food: i.food,
    quantity: i.q && i.q > 0 ? i.q : 0,
    unit: i.unit,
  }));
  const totals = calculateMealTotals(validItems);
  const servingCount = parseNumber(servings);
  const servingsError =
    servingCount === null ||
    !Number.isInteger(servingCount) ||
    servingCount < 1 ||
    servingCount > 1000
      ? "Enter a whole number from 1 to 1000."
      : undefined;
  const perServing =
    !servingsError && servingCount !== null
      ? calculateMealTotals(
          validItems.map((item) => ({
            ...item,
            quantity: item.quantity / servingCount,
          })),
        )
      : null;

  const stepServings = (d: number) =>
    setServings(
      String(
        Math.min(
          1000,
          Math.max(
            1,
            (servingCount && Number.isInteger(servingCount)
              ? servingCount
              : 1) + d,
          ),
        ),
      ),
    );
  // What the footer shows: one serving for a batch, the whole thing for a single meal.
  const shown = perServing ?? totals;
  const isBatch = !servingsError && (servingCount ?? 1) > 1;
  const MACROS = [
    { key: "protein", letter: "P", label: "Protein", grams: shown.protein },
    { key: "carbs", letter: "C", label: "Carbs", grams: shown.carbs },
    { key: "fat", letter: "F", label: "Fat", grams: shown.fat },
  ] as const;

  const nameError =
    submitted && !name.trim() ? "Give this meal a name." : undefined;
  const itemsError =
    submitted && items.length === 0 ? "Add at least one food." : undefined;
  const itemError = (i: DraftItem) =>
    submitted ? validateQuantity(i.quantity) : undefined;

  const update = (key: string, patch: Partial<DraftItem>) =>
    setItems((list) =>
      list.map((i) => (i.key === key ? { ...i, ...patch } : i)),
    );

  const addFood = async (picked: Food) => {
    const food = await ensureSavedFood(picked);
    setItems((list) => [
      {
        key: nextKey(),
        foodId: food.id,
        food: snapshotFood(food),
        quantity: String(food.servingAmount),
        unit: food.servingUnit,
      },
      ...list,
    ]);
    setPicking(false);
  };

  const save = async () => {
    setSubmitted(true);
    if (
      !name.trim() ||
      !items.length ||
      servingsError ||
      items.some((i) => validateQuantity(i.quantity))
    )
      return;
    await saveMeal(
      {
        name,
        servings: servingCount!,
        items: items.map((i) => ({
          foodId: i.foodId,
          food: i.food,
          quantity: parseNumber(i.quantity)!,
          unit: i.unit,
        })),
      },
      existing?.id,
    );
    closeSheet();
    showToast(existing ? "Meal updated" : `${name.trim()} saved`);
  };

  if (creating) {
    return (
      <InlineCreateFood
        prefill={creating.prefill}
        onBack={() => setCreating(null)}
        onClose={closeSheet}
        onCreated={(f) => {
          setCreating(null);
          void addFood(f);
        }}
      />
    );
  }

  if (picking) {
    return (
      <Sheet
        open
        tall
        title="Add to Meal"
        subtitle={name || "New meal"}
        onClose={closeSheet}
        onBack={() => setPicking(false)}
      >
        <FoodPicker
          foods={foods}
          recent={recentFoods}
          onSelect={(f) => void addFood(f)}
          selectLabel="Add"
          onCreate={(prefill) => setCreating({ prefill })}
        />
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
        <div className="grid gap-2.5">
          {items.length > 0 && (
            <div
              className="flex items-center gap-3 rounded-2xl bg-canvas px-3 py-2.5"
              aria-live="polite"
            >
              <div className="min-w-0 leading-none">
                <p className="tabular">
                  <span className="text-[24px] font-bold">
                    {formatCalories(shown.calories)}
                  </span>
                  <span className="ml-1 text-[13px] font-medium text-muted">
                    cal
                  </span>
                </p>
                <p className="mt-1 truncate text-[11.5px] text-muted">
                  {isBatch
                    ? `per serving · makes ${servingCount}`
                    : "meal total"}
                </p>
              </div>
              <ul className="ml-auto flex min-w-0 flex-1 flex-wrap justify-end gap-1.5">
                {MACROS.map((m) => (
                  <li
                    key={m.key}
                    aria-label={`${m.label} ${formatGrams(m.grams)} grams`}
                    className="tabular rounded-full px-2.5 py-1 text-[13px] font-bold"
                    style={{
                      background: `var(--color-${m.key}-soft)`,
                      color: `var(--color-${m.key}-ink)`,
                    }}
                  >
                    {m.letter} {formatGrams(m.grams)}g
                  </li>
                ))}
              </ul>
            </div>
          )}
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
        </div>
      }
    >
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
          <TextField
            label="Meal name"
            placeholder="Breakfast Bowl"
            value={name}
            onValueChange={setName}
            error={nameError}
            fieldClassName="min-w-0"
            className="min-w-0 max-w-full"
            autoCapitalize="words"
            data-autofocus={existing ? undefined : ""}
          />
          {/* Quantities below are for the whole batch; this splits it into servings. */}
          <div className="flex shrink-0 flex-col gap-1.5">
            <label
              htmlFor="meal-servings"
              className="text-sm font-medium text-ink"
            >
              Servings
            </label>
            <div
              className={cn(
                "flex h-12 items-center rounded-2xl border bg-surface",
                submitted && servingsError ? "border-danger" : "border-line",
              )}
            >
              <button
                type="button"
                onClick={() => stepServings(-1)}
                aria-label="One less serving"
                className="grid h-full w-9 place-items-center rounded-l-2xl text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-brand-500"
              >
                <Minus className="size-4" aria-hidden />
              </button>
              <input
                id="meal-servings"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="off"
                value={servings}
                onChange={(e) => setServings(e.target.value)}
                onFocus={(e) => e.currentTarget.select()}
                aria-invalid={Boolean(submitted && servingsError)}
                className="tabular h-full w-9 bg-transparent text-center text-base font-semibold focus:outline-none"
              />
              <button
                type="button"
                onClick={() => stepServings(1)}
                aria-label="One more serving"
                className="grid h-full w-9 place-items-center rounded-r-2xl text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-brand-500"
              >
                <Plus className="size-4" aria-hidden />
              </button>
            </div>
          </div>
        </div>
        {submitted && servingsError && (
          <p role="alert" className="-mt-2 text-[13px] font-medium text-danger">
            Servings: {servingsError}
          </p>
        )}
        <p className="-mt-2 text-[12.5px] text-muted">
          Use 1 for a single meal, or how many portions a batch makes.
        </p>

        <section aria-labelledby="meal-items" className="min-w-0">
          <div className="mb-2 flex min-w-0 items-center justify-between gap-2">
            <div className="min-w-0">
              <h3 id="meal-items" className="text-sm font-medium">
                Foods in this meal
              </h3>
              <p className="text-[12px] text-muted">
                {items.length} item{items.length === 1 ? "" : "s"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPicking(true)}
              className={cn(
                "inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-2xl border px-3 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-brand-500",
                itemsError
                  ? "border-danger text-danger"
                  : "border-brand-200 bg-brand-50/60 text-brand-700 hover:bg-brand-50",
              )}
            >
              <Plus className="size-4" aria-hidden /> Add food
            </button>
          </div>

          {items.length > 0 && (
            <ul className="min-w-0 divide-y divide-line overflow-hidden rounded-2xl bg-surface shadow-card">
              {items.map((i) => {
                const q = parseNumber(i.quantity);
                const n = scaleNutritionByQuantity(
                  i.food,
                  q && q > 0 ? q : 0,
                  i.unit,
                );
                const units = compatibleUnits(i.food.servingUnit);
                const err = itemError(i);
                const field = cn(
                  "h-10 rounded-xl border bg-surface text-base focus:outline-none focus:ring-4",
                  err
                    ? "border-danger focus:ring-danger/15"
                    : "border-line focus:border-brand-500 focus:ring-brand-500/15",
                );
                return (
                  <li key={i.key} className="min-w-0 px-3 py-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14.5px] font-medium leading-tight">
                          {i.food.name}
                        </p>
                        <p className="tabular text-[12px] text-muted">
                          {formatCalories(n.calories)} cal
                        </p>
                      </div>
                      <input
                        aria-label={`Quantity of ${i.food.name}`}
                        aria-invalid={Boolean(err)}
                        inputMode="decimal"
                        autoComplete="off"
                        value={i.quantity}
                        onChange={(e) =>
                          update(i.key, { quantity: e.target.value })
                        }
                        onFocus={(e) => e.currentTarget.select()}
                        className={cn(field, "tabular w-14 min-w-0 shrink-0 px-1 text-center")}
                      />
                      {units.length > 1 ? (
                        <select
                          aria-label={`Unit for ${i.food.name}`}
                          value={i.unit}
                          onChange={(e) =>
                            update(i.key, { unit: e.target.value })
                          }
                          className={cn(field, "w-[4.75rem] min-w-0 shrink-0 px-1.5")}
                        >
                          {units.map((u) => (
                            <option key={u} value={u}>
                              {unitShort(u)}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="flex h-10 w-[4.75rem] min-w-0 shrink-0 items-center justify-center truncate rounded-xl bg-line/50 px-1.5 text-[14px] text-muted">
                          {unitShort(i.unit)}
                        </span>
                      )}
                      <IconButton
                        label={`Remove ${i.food.name}`}
                        className="size-9"
                        onClick={() =>
                          setItems((list) =>
                            list.filter((x) => x.key !== i.key),
                          )
                        }
                      >
                        <X className="size-4" />
                      </IconButton>
                    </div>
                    {err && (
                      <p
                        role="alert"
                        className="mt-1 text-[12.5px] font-medium text-danger"
                      >
                        {err}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {items.length === 0 && (
            <p className="rounded-2xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">
              No foods added yet. Tap Add food to get started.
            </p>
          )}
          {itemsError && (
            <p
              role="alert"
              className="mt-1.5 text-[13px] font-medium text-danger"
            >
              {itemsError}
            </p>
          )}
        </section>
      </div>
    </Sheet>
  );
}

/** Create a food without leaving the meal builder (keeps the draft intact). */
function InlineCreateFood({
  prefill,
  onBack,
  onClose,
  onCreated,
}: {
  prefill?: string;
  onBack: () => void;
  onClose: () => void;
  onCreated: (f: Food) => void;
}) {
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
