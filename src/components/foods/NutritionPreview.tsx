"use client";

import { formatCalories, formatGrams } from "@/lib/nutrition";
import type { Nutrition } from "@/lib/types";
import { cn } from "@/components/ui/cn";

/** Live calorie + macro preview shown while choosing a quantity. */
export function NutritionPreview({ n, className, title = "This adds" }: { n: Nutrition; className?: string; title?: string }) {
  return (
    <div className={cn("rounded-3xl bg-surface p-4 shadow-card", className)} aria-live="polite">
      <p className="text-[12px] font-semibold uppercase tracking-wide text-muted">{title}</p>
      <div className="mt-2 grid grid-cols-4 gap-2">
        <Cell label="Calories" value={formatCalories(n.calories)} unit="" big />
        <Cell label="Protein" value={formatGrams(n.protein)} unit="g" color="var(--color-protein)" />
        <Cell label="Carbs" value={formatGrams(n.carbs)} unit="g" color="var(--color-carbs)" />
        <Cell label="Fat" value={formatGrams(n.fat)} unit="g" color="var(--color-fat)" />
      </div>
    </div>
  );
}

function Cell({ label, value, unit, color, big }: { label: string; value: string; unit: string; color?: string; big?: boolean }) {
  return (
    <div className={cn("rounded-2xl px-2 py-2.5 text-center", big ? "bg-brand-50" : "bg-canvas")}>
      <p className={cn("tabular font-bold leading-tight", big ? "text-[22px] text-brand-700" : "text-[18px]")}>
        {value}
        <span className="text-[12px] font-medium text-muted">{unit}</span>
      </p>
      <p className="mt-0.5 flex items-center justify-center gap-1 text-[11.5px] text-muted">
        {color && <span aria-hidden className="size-1.5 rounded-full" style={{ background: color }} />}
        {label}
      </p>
    </div>
  );
}
