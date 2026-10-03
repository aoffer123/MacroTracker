"use client";

import { useMemo, useState } from "react";
import { Clock, Plus, UtensilsCrossed } from "lucide-react";
import type { Food } from "@/lib/types";
import { SearchInput } from "@/components/ui/SearchInput";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { FoodRow } from "./FoodRow";

interface Props {
  foods: Food[];
  recent?: Food[];
  onSelect: (food: Food) => void;
  onCreate: (prefillName?: string) => void;
  selectLabel?: string;
}

export function filterFoods(foods: Food[], query: string): Food[] {
  const q = query.trim().toLowerCase();
  const sorted = [...foods].sort((a, b) => a.name.localeCompare(b.name));
  if (!q) return sorted;
  const words = q.split(/\s+/);
  return sorted
    .filter((f) => words.every((w) => f.name.toLowerCase().includes(w)))
    .sort((a, b) => Number(b.name.toLowerCase().startsWith(q)) - Number(a.name.toLowerCase().startsWith(q)));
}

/** Search + recent + all foods. Used by Add Food and the meal builder. */
export function FoodPicker({ foods, recent = [], onSelect, onCreate, selectLabel = "Select" }: Props) {
  const [query, setQuery] = useState("");
  const results = useMemo(() => filterFoods(foods, query), [foods, query]);
  const showRecent = !query && recent.length > 0;

  return (
    <div className="grid gap-3">
      <SearchInput value={query} onChange={setQuery} placeholder="Search your foods" autoFocus />

      <button
        type="button"
        onClick={() => onCreate(query.trim() || undefined)}
        className="flex items-center gap-3 rounded-3xl border border-dashed border-brand-200 bg-brand-50/60 px-4 py-3 text-left font-semibold text-brand-700 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-500"
      >
        <span className="flex size-9 items-center justify-center rounded-full bg-brand-600 text-white">
          <Plus className="size-5" aria-hidden />
        </span>
        {query.trim() ? `Create “${query.trim()}”` : "Create a new food"}
      </button>

      {showRecent && (
        <section aria-labelledby="recent-foods">
          <h3 id="recent-foods" className="mb-1.5 flex items-center gap-1.5 px-1 text-[12px] font-semibold uppercase tracking-wide text-muted">
            <Clock className="size-3.5" aria-hidden /> Recent
          </h3>
          <ul className="divide-y divide-line overflow-hidden rounded-3xl bg-surface shadow-card">
            {recent.map((f) => (
              <FoodRow key={f.id} food={f} onSelect={() => onSelect(f)} selectLabel={selectLabel} />
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="all-foods">
        <h3 id="all-foods" className="mb-1.5 px-1 text-[12px] font-semibold uppercase tracking-wide text-muted">
          {query ? `${results.length} result${results.length === 1 ? "" : "s"}` : "My Foods"}
        </h3>
        {results.length > 0 ? (
          <ul className="divide-y divide-line overflow-hidden rounded-3xl bg-surface shadow-card">
            {results.map((f) => (
              <FoodRow key={f.id} food={f} onSelect={() => onSelect(f)} selectLabel={selectLabel} />
            ))}
          </ul>
        ) : (
          <div className="rounded-3xl bg-surface shadow-card">
            <EmptyState
              icon={<UtensilsCrossed className="size-5" />}
              title={foods.length ? "No matches" : "You haven’t created any custom foods yet."}
              description={foods.length ? "Try another word, or create it as a new food." : "Foods you create are saved here for one-tap logging."}
              action={
                <Button variant="soft" onClick={() => onCreate(query.trim() || undefined)} icon={<Plus className="size-4" />}>
                  {foods.length ? "Create food" : "Create Your First Food"}
                </Button>
              }
            />
          </div>
        )}
      </section>
    </div>
  );
}
