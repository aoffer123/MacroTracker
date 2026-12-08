"use client";

import { useId, useState } from "react";
import { ChevronDown, ChevronRight, Pencil } from "lucide-react";
import { calculateMealTotals, formatCalories, formatGrams } from "@/lib/nutrition";
import type { DiaryEntry, LoggedMealGroup } from "@/lib/types";
import { MacroInline } from "@/components/ui/MacroInline";
import { useUI } from "@/state/UIProvider";
import { EntryRow } from "./EntryRow";

/** One compact diary row for all ingredients logged from the same saved meal. */
export function LoggedMealRow({ group, entries }: { group: LoggedMealGroup; entries: DiaryEntry[] }) {
  const [expanded, setExpanded] = useState(false);
  const detailsId = useId();
  const { openSheet } = useUI();
  const totals = calculateMealTotals(entries);
  const servingCount = formatGrams(group.servings);

  return (
    <li>
      <div className="flex items-center gap-1 pr-2 transition-colors hover:bg-canvas/70">
        <button
          type="button"
          onClick={() => setExpanded((open) => !open)}
          aria-expanded={expanded}
          aria-controls={detailsId}
          aria-label={`${group.name}, ${servingCount} ${group.servings === 1 ? "serving" : "servings"}, ${formatCalories(totals.calories)} calories. ${expanded ? "Hide" : "Show"} ingredients`}
          className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left focus-visible:outline-2 focus-visible:outline-brand-500"
        >
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold text-ink">{group.name}</p>
            <p className="mt-0.5 text-[12px] text-muted">
              {servingCount} {group.servings === 1 ? "serving" : "servings"} · {entries.length} {entries.length === 1 ? "ingredient" : "ingredients"}
            </p>
            <div className="mt-1 text-[12.5px] text-muted"><MacroInline n={totals} /></div>
          </div>
          <span className="tabular shrink-0 text-[15px] font-semibold text-ink">{formatCalories(totals.calories)}</span>
          {expanded ? <ChevronDown aria-hidden className="size-4 shrink-0 text-muted" /> : <ChevronRight aria-hidden className="size-4 shrink-0 text-muted" />}
        </button>
        <button
          type="button"
          onClick={() => openSheet({ kind: "editLoggedMeal", groupId: group.id })}
          aria-label={`Edit servings or delete ${group.name}`}
          className="flex size-10 shrink-0 items-center justify-center rounded-xl text-muted hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-brand-500"
        >
          <Pencil aria-hidden className="size-4" />
        </button>
      </div>
      {expanded && (
        <div id={detailsId} className="border-t border-line bg-canvas/40">
          <p className="px-4 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-muted">Ingredients</p>
          <ul className="divide-y divide-line/70">
            {entries.map((entry) => <EntryRow key={entry.id} entry={entry} readOnly />)}
          </ul>
        </div>
      )}
    </li>
  );
}
