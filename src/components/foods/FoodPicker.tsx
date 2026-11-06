"use client";

import { useMemo, useState } from "react";
import {
  BookOpenIcon,
  ClockIcon,
  PlusIcon,
  BarcodeIcon,
  ForkKnifeIcon,
  PencilSimpleIcon,
  BookmarkSimpleIcon,
  CaretDownIcon,
} from "@phosphor-icons/react";
import {
  CATALOG_CATEGORIES,
  FOOD_CATALOG,
  catalogAsFood,
  searchCatalog,
  type CatalogFood,
} from "@/lib/foodCatalog";
import type { Food } from "@/lib/types";
import { SearchInput } from "@/components/ui/SearchInput";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { Segmented } from "@/components/ui/Segmented";
import { FoodRow } from "./FoodRow";

interface Props {
  foods: Food[];
  recent?: Food[];
  onSelect: (food: Food) => void;
  onCreate: (prefillName?: string) => void;
  /** Shows a barcode button when set. */
  onScan?: () => void;
  selectLabel?: string;
  onCreateMeal?: () => void;
}

export function filterFoods(foods: Food[], query: string): Food[] {
  const q = query.trim().toLowerCase();
  const sorted = [...foods].sort((a, b) => a.name.localeCompare(b.name));
  if (!q) return sorted;
  const words = q.split(/\s+/);
  return sorted
    .filter((f) => words.every((w) => f.name.toLowerCase().includes(w)))
    .sort(
      (a, b) =>
        Number(b.name.toLowerCase().startsWith(q)) -
        Number(a.name.toLowerCase().startsWith(q)),
    );
}

type Tab = "mine" | "library";

function SectionLabel({
  id,
  children,
  icon,
}: {
  id: string;
  children: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <h3
      id={id}
      className="mb-1.5 flex items-center gap-1.5 px-1 text-[12px] font-semibold uppercase tracking-wide text-muted"
    >
      {icon}
      {children}
    </h3>
  );
}

function LibraryList({
  items,
  onSelect,
  selectLabel,
}: {
  items: CatalogFood[];
  onSelect: (f: Food) => void;
  selectLabel: string;
}) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-3xl bg-surface shadow-card">
      {items.map((item) => (
        <FoodRow
          key={item.id}
          food={catalogAsFood(item, "")}
          note={item.note}
          onSelect={() => onSelect(catalogAsFood(item, ""))}
          selectLabel={selectLabel}
        />
      ))}
    </ul>
  );
}

/** Search your foods and the built-in library, scan a barcode, or create a food. */
export function FoodPicker({
  foods,
  recent = [],
  onSelect,
  onCreate,
  onScan,
  selectLabel = "Select",
  onCreateMeal,
}: Props) {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<Tab>(foods.length ? "mine" : "library");
  const [category, setCategory] = useState(CATALOG_CATEGORIES[0]);
  const results = useMemo(() => filterFoods(foods, query), [foods, query]);
  const libraryResults = useMemo(() => searchCatalog(query), [query]);
  const searching = query.trim().length > 0;

  return (
    <div className="grid gap-3">
      {/* Primary action: search and log food */}
      <SearchInput
        value={query}
        onChange={setQuery}
        placeholder="Search foods to log..."
        autoFocus
      />

      {/* Secondary actions: creating new items */}
      <details className="group rounded-2xl border border-brand-200 bg-brand-50/70">
        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-3 py-3 transition-colors active:bg-brand-100/50 focus-visible:outline-2 focus-visible:outline-brand-500 [&::-webkit-details-marker]:hidden">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white">
            <PlusIcon size={20} weight="bold" aria-hidden="true" />
          </span>

          <span className="min-w-0 flex-1">
            <span className="block text-[14px] font-bold text-ink">
              Create New
            </span>

            <span className="mt-0.5 block text-[12px] text-muted">
              Custom food, barcode, or saved meal
            </span>
          </span>

          <CaretDownIcon
            size={18}
            weight="bold"
            className="shrink-0 text-brand-600 transition-transform duration-200 group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>

        <div className="grid gap-1 border-t border-line p-2">
          {/* Manual food entry */}
          <button
            type="button"
            onClick={() => onCreate(query.trim() || undefined)}
            className="flex min-h-12 items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-brand-50 active:bg-brand-50"
          >
            <PencilSimpleIcon
              size={20}
              weight="duotone"
              className="shrink-0 text-brand-600"
            />

            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold text-ink">
                Enter Food Manually
              </span>
              <span className="block text-[12px] text-muted">
                Enter serving size and nutrition
              </span>
            </span>
          </button>

          {/* Barcode lookup */}
          {onScan && (
            <button
              type="button"
              onClick={onScan}
              className="flex min-h-12 items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-brand-50 active:bg-brand-50"
            >
              <BarcodeIcon
                size={20}
                weight="duotone"
                className="shrink-0 text-brand-600"
              />

              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold text-ink">
                  Scan Barcode
                </span>
                <span className="block text-[12px] text-muted">
                  Look up a packaged food
                </span>
              </span>
            </button>
          )}

          {/* Create saved meal */}
          {onCreateMeal && (
            <button
              type="button"
              onClick={onCreateMeal}
              className="flex min-h-12 items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-brand-50 active:bg-brand-50"
            >
              <BookmarkSimpleIcon
                size={20}
                weight="duotone"
                className="shrink-0 text-brand-600"
              />

              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold text-ink">
                  Create Saved Meal
                </span>
                <span className="block text-[12px] text-muted">
                  Combine foods into a reusable meal
                </span>
              </span>
            </button>
          )}
        </div>
      </details>

      {searching ? (
        <>
          <section aria-labelledby="mine-results">
            <SectionLabel id="mine-results">
              My foods · {results.length}
            </SectionLabel>
            {results.length ? (
              <ul className="divide-y divide-line overflow-hidden rounded-3xl bg-surface shadow-card">
                {results.map((f) => (
                  <FoodRow
                    key={f.id}
                    food={f}
                    onSelect={() => onSelect(f)}
                    selectLabel={selectLabel}
                  />
                ))}
              </ul>
            ) : (
              <p className="rounded-3xl bg-surface px-4 py-3 text-sm text-muted shadow-card">
                No saved foods match.
              </p>
            )}
          </section>
          <section aria-labelledby="library-results">
            <SectionLabel
              id="library-results"
              icon={<BookOpenIcon size={14} aria-hidden="true" />}
            >
              Food library · {libraryResults.length}
            </SectionLabel>
            {libraryResults.length ? (
              <LibraryList
                items={libraryResults}
                onSelect={onSelect}
                selectLabel={selectLabel}
              />
            ) : (
              <p className="rounded-3xl bg-surface px-4 py-3 text-sm text-muted shadow-card">
                Not in the library. Try another word, scan the barcode, or
                create it.
              </p>
            )}
          </section>
        </>
      ) : (
        <>
          <Segmented
            label="Show"
            value={tab}
            onChange={setTab}
            options={[
              { value: "mine", label: "My foods" },
              { value: "library", label: "Food library" },
            ]}
          />

          {tab === "mine" ? (
            <>
              {recent.length > 0 && (
                <section aria-labelledby="recent-foods">
                  <SectionLabel
                    id="recent-foods"
                    icon={<ClockIcon size={14} aria-hidden="true" />}
                  >
                    Recent
                  </SectionLabel>
                  <ul className="divide-y divide-line overflow-hidden rounded-3xl bg-surface shadow-card">
                    {recent.map((f) => (
                      <FoodRow
                        key={f.id}
                        food={f}
                        onSelect={() => onSelect(f)}
                        selectLabel={selectLabel}
                      />
                    ))}
                  </ul>
                </section>
              )}
              <section aria-labelledby="all-foods">
                <SectionLabel id="all-foods">My Foods</SectionLabel>
                {results.length > 0 ? (
                  <ul className="divide-y divide-line overflow-hidden rounded-3xl bg-surface shadow-card">
                    {results.map((f) => (
                      <FoodRow
                        key={f.id}
                        food={f}
                        onSelect={() => onSelect(f)}
                        selectLabel={selectLabel}
                      />
                    ))}
                  </ul>
                ) : (
                  <div className="rounded-3xl bg-surface shadow-card">
                    <EmptyState
                      icon={
                        <ForkKnifeIcon
                          size={20}
                          weight="duotone"
                          aria-hidden="true"
                        />
                      }
                      title="You haven’t created any custom foods yet."
                      description="Pick something from the Food library, scan a barcode, or create your own."
                      action={
                        <Button
                          variant="soft"
                          onClick={() => setTab("library")}
                          icon={
                            <BookOpenIcon
                              size={16}
                              weight="bold"
                              aria-hidden="true"
                            />
                          }
                        >
                          Browse the Food library
                        </Button>
                      }
                    />
                  </div>
                )}
              </section>
            </>
          ) : (
            <section aria-labelledby="library-browse" className="grid gap-3">
              <h3 id="library-browse" className="sr-only">
                Food library
              </h3>
              <div
                className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1"
                role="group"
                aria-label="Food categories"
              >
                {CATALOG_CATEGORIES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={category === c}
                    onClick={() => setCategory(c)}
                    className={
                      "h-9 shrink-0 rounded-full border px-3.5 text-[13px] font-semibold focus-visible:outline-2 focus-visible:outline-brand-500 " +
                      (category === c
                        ? "border-brand-500 bg-brand-50 text-brand-700"
                        : "border-line bg-surface text-muted hover:text-ink")
                    }
                  >
                    {c}
                  </button>
                ))}
              </div>
              <LibraryList
                items={FOOD_CATALOG.filter((f) => f.category === category)}
                onSelect={onSelect}
                selectLabel={selectLabel}
              />
              <p className="px-1 text-[12px] text-muted">
                Typical values based on USDA averages. Brands vary, so a package
                label always wins.
              </p>
            </section>
          )}
        </>
      )}
    </div>
  );
}
