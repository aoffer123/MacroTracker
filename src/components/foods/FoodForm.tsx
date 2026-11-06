"use client";

import { useMemo, useState } from "react";
import { calculateCaloriesFromMacros, formatCalories } from "@/lib/nutrition";
import type { Food } from "@/lib/types";
import { isPresetUnit, UNIT_OPTIONS } from "@/lib/units";
import { hasErrors, parseNumber, validateFoodForm, type FieldErrors, type FoodFormField, type FoodFormValues } from "@/lib/validation";
import type { FoodInput } from "@/state/AppDataProvider";
import { NumberField, SelectField, TextField } from "@/components/ui/Field";

const EMPTY: FoodFormValues = { name: "", servingAmount: "1", servingUnit: "serving", customUnit: "", protein: "", carbs: "", fat: "", calories: "" };

export type FoodFormPrefill = Partial<FoodFormValues>;

function toValues(food?: Food, prefill?: FoodFormPrefill): FoodFormValues {
  if (!food) {
    const v = { ...EMPTY, ...prefill };
    // Units we don't list become a custom unit.
    if (v.servingUnit && v.servingUnit !== "custom" && !isPresetUnit(v.servingUnit)) {
      v.customUnit = v.servingUnit;
      v.servingUnit = "custom";
    }
    return v;
  }
  const preset = isPresetUnit(food.servingUnit);
  return {
    name: food.name,
    servingAmount: String(food.servingAmount),
    servingUnit: preset ? food.servingUnit : "custom",
    customUnit: preset ? "" : food.servingUnit,
    protein: String(food.protein),
    carbs: String(food.carbs),
    fat: String(food.fat),
    calories: food.caloriesManual ? String(food.calories) : "",
  };
}

/** Form state + validation, kept apart from markup so it can be reused. */
export function useFoodForm(initial?: Food, prefill?: FoodFormPrefill) {
  const [values, setValues] = useState<FoodFormValues>(() => toValues(initial, prefill));
  const [errors, setErrors] = useState<FieldErrors<FoodFormField>>({});
  const [submitted, setSubmitted] = useState(false);

  const set = (field: FoodFormField) => (value: string) => {
    const next = { ...values, [field]: value };
    setValues(next);
    if (submitted) setErrors(validateFoodForm(next));
  };

  const calculatedCalories = useMemo(
    () =>
      calculateCaloriesFromMacros({
        protein: parseNumber(values.protein) ?? 0,
        carbs: parseNumber(values.carbs) ?? 0,
        fat: parseNumber(values.fat) ?? 0,
      }),
    [values.protein, values.carbs, values.fat],
  );

  /** Returns the parsed input, or null (and shows errors) if invalid. */
  const submit = (): FoodInput | null => {
    setSubmitted(true);
    const errs = validateFoodForm(values);
    setErrors(errs);
    if (hasErrors(errs)) return null;
    const manual = parseNumber(values.calories);
    return {
      name: values.name,
      servingAmount: parseNumber(values.servingAmount)!,
      servingUnit: values.servingUnit === "custom" ? values.customUnit.trim().toLowerCase() : values.servingUnit,
      protein: parseNumber(values.protein) ?? 0,
      carbs: parseNumber(values.carbs) ?? 0,
      fat: parseNumber(values.fat) ?? 0,
      calories: manual,
    };
  };

  return { values, errors, set, calculatedCalories, submit };
}

type FormApi = ReturnType<typeof useFoodForm>;

const unitOptions = [...UNIT_OPTIONS.map((u) => ({ value: u.value, label: u.label })), { value: "custom", label: "Custom unit…" }];

export function FoodFormFields({ form, formId, onSubmit }: { form: FormApi; formId: string; onSubmit: () => void }) {
  const { values, errors, set, calculatedCalories } = form;
  const manual = values.calories.trim() !== "";
  const diff = manual ? (parseNumber(values.calories) ?? 0) - calculatedCalories : 0;

  return (
    <form
      id={formId}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="grid gap-4"
    >
      <TextField
        label="Food name"
        placeholder="e.g. Chicken breast"
        value={values.name}
        onValueChange={set("name")}
        error={errors.name}
        autoCapitalize="words"
        enterKeyHint="next"
        data-autofocus=""
      />

      <fieldset className="grid gap-2">
        <legend className="mb-1.5 text-sm font-medium">Serving size</legend>
        <div className="grid grid-cols-[1fr_1.4fr] gap-2">
          <NumberField label="Serving amount" hideLabel placeholder="100" value={values.servingAmount} onValueChange={set("servingAmount")} error={errors.servingAmount} />
          <SelectField label="Serving unit" hideLabel value={values.servingUnit} options={unitOptions} onValueChange={set("servingUnit")} />
        </div>
        {values.servingUnit === "custom" && (
          <TextField label="Custom unit" placeholder="bar, scoop, packet…" value={values.customUnit} onValueChange={set("customUnit")} error={errors.customUnit} autoCapitalize="none" />
        )}
      </fieldset>

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Macros per serving</legend>
        <div className="grid grid-cols-3 gap-2">
          <NumberField label="Protein" placeholder="0" suffix="g" value={values.protein} onValueChange={set("protein")} error={errors.protein} />
          <NumberField label="Carbs" placeholder="0" suffix="g" value={values.carbs} onValueChange={set("carbs")} error={errors.carbs} />
          <NumberField label="Fat" placeholder="0" suffix="g" value={values.fat} onValueChange={set("fat")} error={errors.fat} />
        </div>
      </fieldset>

      <div className="rounded-3xl bg-brand-50 p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[13px] font-medium text-brand-700">Calculated from macros</p>
            <p className="text-[12px] text-muted">protein × 4 + carbs × 4 + fat × 9</p>
          </div>
          <p className="tabular text-[28px] font-bold leading-none text-brand-700" aria-live="polite">
            {formatCalories(calculatedCalories)}
            <span className="ml-1 text-[13px] font-medium">cal</span>
          </p>
        </div>
      </div>

      <NumberField
        label="Calories (optional)"
        placeholder={`Leave blank to use ${formatCalories(calculatedCalories)}`}
        suffix="cal"
        value={values.calories}
        onValueChange={set("calories")}
        error={errors.calories}
        hint={
          manual && Math.abs(diff) >= 15
            ? `Using your number. Macros add up to ${formatCalories(calculatedCalories)} cal, which is normal for labels that round.`
            : "Only fill this in if the label says something different."
        }
      />
    </form>
  );
}
