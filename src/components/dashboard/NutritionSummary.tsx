"use client";

import { calculateRemainingMacros, formatCalories, formatGrams, progress, zoneStatus, type ZoneStatus } from "@/lib/nutrition";
import type { MacroGoals, Nutrition } from "@/lib/types";
import { Card } from "@/components/ui/Card";
import { ProgressBar, ProgressRing } from "@/components/ui/Progress";
import { cn } from "@/components/ui/cn";

interface Props {
  goals: MacroGoals;
  consumed: Nutrition;
  compact?: boolean;
}

/**
 * Calories as the hero metric with protein/carbs/fat bars underneath.
 * Within 10% of a goal counts as "in the zone" (green); a bit over is amber, never red.
 */
export function NutritionSummary({ goals, consumed, compact }: Props) {
  const remaining = calculateRemainingMacros(goals, consumed);
  const calZone = zoneStatus(consumed.calories, goals.calorieGoal);
  const over = remaining.calories < 0;

  const bars = (
    <div className="grid grid-cols-3 gap-3">
      <MacroBar name="Protein" consumed={consumed.protein} goal={goals.proteinGoal} color="var(--color-protein)" track="var(--color-protein-soft)" />
      <MacroBar name="Carbs" consumed={consumed.carbs} goal={goals.carbGoal} color="var(--color-carbs)" track="var(--color-carbs-soft)" />
      <MacroBar name="Fat" consumed={consumed.fat} goal={goals.fatGoal} color="var(--color-fat)" track="var(--color-fat-soft)" />
    </div>
  );

  if (compact) {
    return (
      <Card className="p-4">
        <div className="flex items-center gap-4">
          <ProgressRing
            value={progress(consumed.calories, goals.calorieGoal)}
            tone={calZone === "over" ? "warn" : "brand"}
            size={104}
            stroke={10}
            label={`${formatCalories(consumed.calories)} of ${formatCalories(goals.calorieGoal)} calories eaten`}
          >
            <span className={cn("tabular text-2xl font-bold leading-none tracking-tight", calZone === "over" && "text-warn")}>{formatCalories(Math.abs(remaining.calories))}</span>
            <span className="mt-1 text-[12px] font-medium text-muted">{over ? "over" : "remaining"}</span>
          </ProgressRing>
          <dl className="grid flex-1 gap-3">
            <Stat label="Goal" value={formatCalories(goals.calorieGoal)} />
            <Stat label="Eaten" value={formatCalories(consumed.calories)} accent />
            <Stat label={over ? "Over by" : "Remaining"} value={formatCalories(Math.abs(remaining.calories))} warn={calZone === "over"} />
          </dl>
        </div>
        {calZone === "zone" && (
          <p className="mt-3 rounded-2xl bg-brand-50 px-3 py-2 text-center text-[13.5px] font-semibold text-brand-700" role="status">
            🎯 Calories are in the zone. Close enough counts!
          </p>
        )}
        <div className="mt-4">{bars}</div>
      </Card>
    );
  }

  // Home: a bold "hero" in the theme color, with the macro bars underneath.
  return (
    <Card className="overflow-hidden">
      <div className="bg-hero p-5 text-hero-ink">
        <div className="flex items-center gap-5">
          <ProgressRing
            value={progress(consumed.calories, goals.calorieGoal)}
            size={140}
            stroke={13}
            trackColor="var(--color-hero-track)"
            fillColor={calZone === "over" ? "var(--color-warn)" : "var(--color-pop)"}
            label={`${formatCalories(consumed.calories)} of ${formatCalories(goals.calorieGoal)} calories eaten`}
          >
            <span className="tabular text-[34px] font-bold leading-none tracking-tight">{formatCalories(Math.abs(remaining.calories))}</span>
            <span className="mt-1 text-[12px] font-medium text-hero-muted">{over ? "over" : "remaining"}</span>
          </ProgressRing>
          <dl className="grid flex-1 gap-3">
            {[
              ["Goal", formatCalories(goals.calorieGoal)],
              ["Eaten", formatCalories(consumed.calories)],
              [over ? "Over by" : "Remaining", formatCalories(Math.abs(remaining.calories))],
            ].map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between gap-2 border-b border-white/20 pb-2 last:border-0 last:pb-0">
                <dt className="text-[13px] text-hero-muted">{label}</dt>
                <dd className="tabular text-[17px] font-semibold">
                  {value} <span className="text-[12px] font-normal text-hero-muted">cal</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <p className="mt-4 rounded-2xl bg-white/15 px-3 py-2 text-center text-[13.5px] font-semibold" role="status">
          {calZone === "zone"
            ? "🎯 Calories are in the zone. Close enough counts!"
            : calZone === "over"
              ? "A little over today, and that’s okay. Tomorrow’s a fresh start 💛"
              : consumed.calories === 0
                ? "Ready when you are! Log your first bite ✨"
                : "You’re doing great. Keep it going! ✨"}
        </p>
      </div>
      <div className="p-5">{bars}</div>
    </Card>
  );
}

function Stat({ label, value, accent, warn }: { label: string; value: string; accent?: boolean; warn?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-2 border-b border-line pb-2 last:border-0 last:pb-0">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className={cn("tabular text-[17px] font-semibold", accent && "text-brand-700", warn && "text-warn")}>
        {value} <span className="text-[12px] font-normal text-muted">cal</span>
      </dd>
    </div>
  );
}

const ZONE_TEXT: Record<ZoneStatus, (left: number) => string> = {
  none: () => "",
  under: (left) => `${formatGrams(left)}g left`,
  zone: () => "In the zone ✓",
  over: (left) => `${formatGrams(-left)}g over`,
};

function MacroBar({ name, consumed, goal, color, track }: { name: string; consumed: number; goal: number; color: string; track: string }) {
  const left = goal - consumed;
  const zone = zoneStatus(consumed, goal);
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
      <p className={cn("tabular text-[12px]", zone === "zone" ? "font-semibold text-brand-700" : zone === "over" ? "text-warn" : "text-muted")}>
        {(zone === "none" ? ZONE_TEXT.under : ZONE_TEXT[zone])(left)}
      </p>
    </div>
  );
}
