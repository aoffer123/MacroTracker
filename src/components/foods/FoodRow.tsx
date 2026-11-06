"use client";

import type { ReactNode } from "react";
import { formatCalories } from "@/lib/nutrition";
import type { Food } from "@/lib/types";
import { formatQuantity } from "@/lib/units";
import { MacroBadge } from "@/components/ui/MacroBadge";
import { MacroInline } from "@/components/ui/MacroInline";

/** A tappable food row with a macro badge and optional trailing action. */
export function FoodRow({
  food,
  onSelect,
  trailing,
  selectLabel,
  note,
}: {
  food: Food;
  onSelect: () => void;
  trailing?: ReactNode;
  selectLabel?: string;
  note?: string;
}) {
  return (
    <li className="flex items-center">
      <button
        type="button"
        onClick={onSelect}
        aria-label={selectLabel ? `${selectLabel} ${food.name}` : undefined}
        className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-canvas/70 focus-visible:bg-canvas focus-visible:outline-none"
      >
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <p className="truncate text-[15px] font-medium">{food.name}</p>
            <MacroBadge n={food} />
          </div>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-[12.5px] text-muted">
            <span>{formatQuantity(food.servingAmount, food.servingUnit)}</span>
            <MacroInline n={food} />
          </p>
          {note && <p className="mt-0.5 text-[12px] text-faint">{note}</p>}
        </div>
        <span className="tabular shrink-0 text-right">
          <span className="block text-[15px] font-semibold">{formatCalories(food.calories)}</span>
          <span className="block text-[11px] text-muted">cal</span>
        </span>
      </button>
      {trailing && <div className="pr-2">{trailing}</div>}
    </li>
  );
}
