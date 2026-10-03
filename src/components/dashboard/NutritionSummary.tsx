"use client";

import { calculateRemainingMacros, formatCalories, formatGrams, progress } from "@/lib/nutrition";
import type { MacroGoals, Nutrition } from "@/lib/types";
import { Card } from "@/components/ui/Card";
import { ProgressBar, ProgressRing } from "@/components/ui/Progress";
import { cn } from "@/components/ui/cn";

interface Props {
  goals: MacroGoals;
  consumed: Nutrition;
  compact?: boolean;
}

/** Calories as the hero metric with protein/carbs/fat bars underneath. */
export function NutritionSummary({ goals, consumed, compact }: Props) {
  const remaining = calculateRemainingMacros(goals, consumed);
  const over = remaining.calories < 0;

  return (
    <Card className={cn("p-5", compact && "p-4")}>
      <div className={cn("flex items-center gap-5", compact && "gap-4")}>
        <ProgressRing
          value={progress(consumed.calories, goals.calorieGoal)}
          over={over}
          size={compact ? 104 : 148}
          stroke={compact ? 10 : 13}
          label={`${formatCalories(consumed.calories)} of ${formatCalories(goals.calorieGoal)} calories eaten`}
        >
          <span className={cn("tabular font-bold leading-none tracking-tight", compact ? "text-2xl" : "text-[34px]", over && "text-danger")}>
            {formatCalories(Math.abs(remaining.calories))}
          </span>
          <span className="mt-1 text-[12px] font-medium text-muted">{over ? "over" : "remaining"}</span>
        </ProgressRing>

        <dl className="grid flex-1 gap-3">
          <Stat label="Goal" value={formatCalories(goals.calorieGoal)} />
          <Stat label="Eaten" value={formatCalories(consumed.calories)} accent />
          <Stat label={over ? "Over by" : "Remaining"} value={formatCalories(Math.abs(remaining.calories))} danger={over} />
        </dl>
      </div>

      <div className={cn("mt-5 grid grid-cols-3 gap-3", compact && "mt-4")}>
        <MacroBar name="Protein" consumed={consumed.protein} goal={goals.proteinGoal} color="var(--color-protein)" track="var(--color-protein-soft)" />
        <MacroBar name="Carbs" consumed={consumed.carbs} goal={goals.carbGoal} color="var(--color-carbs)" track="var(--color-carbs-soft)" />
        <MacroBar name="Fat" consumed={consumed.fat} goal={goals.fatGoal} color="var(--color-fat)" track="var(--color-fat-soft)" />
      </div>
    </Card>
  );
}

function Stat({ label, value, accent, danger }: { label: string; value: string; accent?: boolean; danger?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-2 border-b border-line pb-2 last:border-0 last:pb-0">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className={cn("tabular text-[17px] font-semibold", accent && "text-brand-700", danger && "text-danger")}>
        {value} <span className="text-[12px] font-normal text-muted">cal</span>
      </dd>
    </div>
  );
}

function MacroBar({ name, consumed, goal, color, track }: { name: string; consumed: number; goal: number; color: string; track: string }) {
  const left = goal - consumed;
  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex items-center gap-1.5">
        <span aria-hidden className="size-2 rounded-full" style={{ background: color }} />
        <span className="text-[13px] font-semibold">{name}</span>
      </div>
      <ProgressBar value={progress(consumed, goal)} color={color} track={track} label={`${name}: ${formatGrams(consumed)} of ${formatGrams(goal)} grams`} />
      <p className="tabular mt-1.5 text-[13px]">
        <span className="font-semibold">{formatGrams(consumed)}</span>
        <span className="text-muted"> / {formatGrams(goal)}g</span>
      </p>
      <p className={cn("tabular text-[12px]", left < 0 ? "text-danger" : "text-muted")}>
        {left < 0 ? `${formatGrams(-left)}g over` : `${formatGrams(left)}g left`}
      </p>
    </div>
  );
}
