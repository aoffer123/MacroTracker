"use client";

import { compatibleUnits, formatAmount, formatQuantity, UNIT_OPTIONS } from "@/lib/units";
import type { FoodSnapshot } from "@/lib/types";
import { parseNumber } from "@/lib/validation";
import { NumberField, SelectField } from "@/components/ui/Field";
import { cn } from "@/components/ui/cn";

interface Props {
  food: FoodSnapshot;
  quantity: string;
  unit: string;
  error?: string;
  onQuantityChange: (q: string) => void;
  onUnitChange: (u: string) => void;
  autoFocus?: boolean;
}

const MULTIPLIERS = [0.5, 1, 1.5, 2];

/** Quantity + unit inputs with one-tap serving multipliers. */
export function QuantityEditor({ food, quantity, unit, error, onQuantityChange, onUnitChange, autoFocus }: Props) {
  const units = compatibleUnits(food.servingUnit);
  const unitOptions = units.map((u) => ({ value: u, label: UNIT_OPTIONS.find((o) => o.value === u)?.short ?? u }));
  const current = parseNumber(quantity);

  return (
    <div className="grid gap-3">
      <div className="grid grid-cols-[1fr_auto] items-start gap-2">
        <NumberField
          label="Quantity"
          value={quantity}
          onValueChange={onQuantityChange}
          error={error}
          data-autofocus={autoFocus ? "" : undefined}
          onFocus={(e) => e.currentTarget.select()}
          className="text-lg font-semibold"
        />
        {units.length > 1 ? (
          <SelectField label="Unit" value={unit} options={unitOptions} onValueChange={onUnitChange} fieldClassName="w-28" />
        ) : (
          <div className="flex w-28 flex-col gap-1.5">
            <span className="text-sm font-medium">Unit</span>
            <span className="flex h-12 items-center rounded-2xl bg-line/50 px-4 text-base text-muted">{unitOptions[0].label}</span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Quick amounts">
        {MULTIPLIERS.map((m) => {
          const amount = food.servingAmount * m;
          const selected = current === amount && unit === food.servingUnit;
          return (
            <button
              key={m}
              type="button"
              onClick={() => {
                onUnitChange(food.servingUnit);
                onQuantityChange(formatAmount(amount));
              }}
              aria-pressed={selected}
              className={cn(
                "h-10 rounded-full border px-3.5 text-[13.5px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand-500",
                selected ? "border-brand-500 bg-brand-50 text-brand-700" : "border-line bg-surface text-ink hover:bg-canvas",
              )}
            >
              {formatQuantity(amount, food.servingUnit)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
