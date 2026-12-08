"use client";

import { ChevronRight } from "lucide-react";
import { formatCalories } from "@/lib/nutrition";
import type { DiaryEntry } from "@/lib/types";
import { formatQuantity } from "@/lib/units";
import { MacroInline } from "@/components/ui/MacroInline";
import { useUI } from "@/state/UIProvider";

/** Standalone foods remain editable; saved-meal ingredients are view-only. */
export function EntryRow({ entry, readOnly = false }: { entry: DiaryEntry; readOnly?: boolean }) {
  const { openSheet } = useUI();
  const content = (
    <>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-medium">{entry.food.name}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[12.5px] text-muted">
          <span>{formatQuantity(entry.quantity, entry.unit)}</span>
          <MacroInline n={entry.nutrition} />
        </p>
      </div>
      <span className="tabular text-[15px] font-semibold">{formatCalories(entry.nutrition.calories)}</span>
      {!readOnly && <ChevronRight aria-hidden className="size-4 shrink-0 text-faint" />}
    </>
  );

  return (
    <li>
      {readOnly ? (
        <div className="flex w-full items-center gap-3 px-4 py-3">{content}</div>
      ) : (
        <button
          type="button"
          onClick={() => openSheet({ kind: "editEntry", entryId: entry.id })}
          aria-label={`${entry.food.name}, ${formatQuantity(entry.quantity, entry.unit)}, ${formatCalories(entry.nutrition.calories)} calories. Edit`}
          className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-canvas/70 focus-visible:bg-canvas focus-visible:outline-none"
        >
          {content}
        </button>
      )}
    </li>
  );
}
