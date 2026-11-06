"use client";

import {
  LightbulbIcon,
  BarbellIcon,
  LightningIcon,
  DropIcon,
  CaretDownIcon,
  CheckCircleIcon,
  type Icon,
} from "@phosphor-icons/react";

import { translateGrams, type MacroKey } from "@/lib/foodEquivalents";
import { calculateRemainingMacros, formatGrams } from "@/lib/nutrition";
import type { MacroGoals, Nutrition } from "@/lib/types";
import { Card } from "@/components/ui/Card";

const MACROS: Array<{
  key: MacroKey;
  name: string;
  icon: Icon;
  color: string;
  soft: string;
}> = [
  {
    key: "protein",
    name: "Protein",
    icon: BarbellIcon,
    color: "var(--color-protein-ink)",
    soft: "var(--color-protein-soft)",
  },
  {
    key: "carbs",
    name: "Carbs",
    icon: LightningIcon,
    color: "var(--color-carbs-ink)",
    soft: "var(--color-carbs-soft)",
  },
  {
    key: "fat",
    name: "Fat",
    icon: DropIcon,
    color: "var(--color-fat-ink)",
    soft: "var(--color-fat-soft)",
  },
];

export function WhatsLeftCard({
  goals,
  consumed,
}: {
  goals: MacroGoals;
  consumed: Nutrition;
}) {
  const left = calculateRemainingMacros(goals, consumed);

  const rows = MACROS.map((m) => ({
    ...m,
    grams: left[m.key],
    options: translateGrams(m.key, left[m.key]),
  }));

  const allDone = rows.every((r) => r.options.length === 0);

  return (
    <Card className="p-4">
      <details className="group">
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
          {/* Header icon */}
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50">
            <LightbulbIcon
              size={21}
              weight="duotone"
              className="text-brand-600"
              aria-hidden="true"
            />
          </div>

          {/* Header text */}
          <div className="min-w-0 flex-1">
            <h2 className="text-[15px] font-semibold text-ink">
              Ideas to finish your day
            </h2>

            <p className="mt-0.5 text-[12px] leading-snug text-muted">
              {allDone
                ? "You've reached your macro goals!"
                : "Food suggestions to help reach your goals"}
            </p>
          </div>

          {/* Expand/collapse icon */}
          <CaretDownIcon
            size={20}
            weight="bold"
            className="shrink-0 text-muted transition-transform duration-200 group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>

        <div className="mt-3 border-t border-line pt-3">
          {allDone ? (
            <div className="flex items-center gap-2 rounded-xl bg-brand-50 p-3">
              <CheckCircleIcon
                size={20}
                weight="duotone"
                className="shrink-0 text-brand-600"
                aria-hidden="true"
              />

              <p className="text-[13px] font-medium text-brand-700">
                You've hit your macro targets today. Great work!
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {rows.map((r) => {
                const MacroIcon = r.icon;

                return (
                  <li
                    key={r.key}
                    className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    {/* Macro icon */}
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: r.soft,
                        color: r.color,
                      }}
                    >
                      <MacroIcon
                        size={20}
                        weight="duotone"
                        aria-hidden="true"
                      />
                    </div>

                    {/* Macro details */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                        <h3 className="text-[13px] font-semibold text-ink">
                          {r.name}
                        </h3>

                        <span className="tabular text-[12px] text-muted">
                          {r.options.length
                            ? `${formatGrams(r.grams)}g left`
                            : "Complete"}
                        </span>
                      </div>

                      {/* Food suggestions */}
                      <p className="mt-1 text-[13px] leading-relaxed text-muted">
                        {r.options.length === 0
                          ? "You've reached your goal!"
                          : r.options.map((o, i) => (
                              <span key={o.text}>
                                {i > 0 && (
                                  <span className="text-faint">{" or "}</span>
                                )}

                                <span>{o.text}</span>
                              </span>
                            ))}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </details>
    </Card>
  );
}
