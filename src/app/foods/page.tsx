"use client";

import { useMemo, useState } from "react";
import { BookmarkPlus, Pencil, Plus, UtensilsCrossed } from "lucide-react";
import { todayISO } from "@/lib/date";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button, IconButton } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchInput } from "@/components/ui/SearchInput";
import { Segmented } from "@/components/ui/Segmented";
import { filterFoods } from "@/components/foods/FoodPicker";
import { FoodRow } from "@/components/foods/FoodRow";
import { MealCard } from "@/components/meals/MealCard";
import { useAppData } from "@/state/AppDataProvider";
import { useUI } from "@/state/UIProvider";

type Tab = "foods" | "meals";

export default function MyFoodsPage() {
  const [tab, setTab] = useState<Tab>("foods");
  const [query, setQuery] = useState("");
  const { foods, meals } = useAppData();
  const { openSheet } = useUI();

  return (
    <>
      <PageHeader
        title="My Foods"
        action={
          <Button
            size="sm"
            onClick={() => openSheet(tab === "foods" ? { kind: "foodForm", prefillName: query.trim() || undefined } : { kind: "mealForm" })}
            icon={<Plus className="size-4" aria-hidden />}
          >
            {tab === "foods" ? "New food" : "New meal"}
          </Button>
        }
      />
      <div className="grid gap-3">
        <Segmented
          label="Show"
          value={tab}
          onChange={setTab}
          options={[
            { value: "foods", label: `Foods · ${foods.length}` },
            { value: "meals", label: `Meals · ${meals.length}` },
          ]}
        />
        <SearchInput value={query} onChange={setQuery} placeholder={tab === "foods" ? "Search saved foods" : "Search saved meals"} />
        {tab === "foods" ? <FoodsList query={query} /> : <MealsList query={query} />}
      </div>
    </>
  );
}

function FoodsList({ query }: { query: string }) {
  const { foods } = useAppData();
  const { openSheet } = useUI();
  const results = useMemo(() => filterFoods(foods, query), [foods, query]);

  if (!foods.length) {
    return (
      <div className="rounded-3xl bg-surface shadow-card">
        <EmptyState
          icon={<UtensilsCrossed className="size-5" />}
          title="You haven’t created any custom foods yet."
          description="Add the foods you eat often and log them in seconds."
          action={
            <Button onClick={() => openSheet({ kind: "foodForm" })} icon={<Plus className="size-4" />}>
              Create Your First Food
            </Button>
          }
        />
      </div>
    );
  }
  if (!results.length) {
    return (
      <div className="rounded-3xl bg-surface shadow-card">
        <EmptyState
          title={`No foods match “${query.trim()}”`}
          action={
            <Button variant="soft" onClick={() => openSheet({ kind: "foodForm", prefillName: query.trim() })} icon={<Plus className="size-4" />}>
              Create “{query.trim()}”
            </Button>
          }
        />
      </div>
    );
  }
  return (
    <>
      <p className="px-1 text-[13px] text-muted">Tap a food to log it today. Use the pencil to edit or delete.</p>
      <ul className="divide-y divide-line overflow-hidden rounded-3xl bg-surface shadow-card">
        {results.map((f) => (
          <FoodRow
            key={f.id}
            food={f}
            selectLabel="Log"
            onSelect={() => openSheet({ kind: "addFood", date: todayISO(), foodId: f.id })}
            trailing={
              <IconButton label={`Edit ${f.name}`} onClick={() => openSheet({ kind: "foodForm", foodId: f.id })}>
                <Pencil className="size-[18px]" />
              </IconButton>
            }
          />
        ))}
      </ul>
    </>
  );
}

function MealsList({ query }: { query: string }) {
  const { meals } = useAppData();
  const { openSheet } = useUI();
  const q = query.trim().toLowerCase();
  const results = [...meals].filter((m) => m.name.toLowerCase().includes(q)).sort((a, b) => a.name.localeCompare(b.name));

  if (!meals.length) {
    return (
      <div className="rounded-3xl bg-surface shadow-card">
        <EmptyState
          icon={<BookmarkPlus className="size-5" />}
          title="No saved meals yet"
          description="Group foods you eat together, like a breakfast bowl, and add them all with one tap."
          action={
            <Button onClick={() => openSheet({ kind: "mealForm" })} icon={<Plus className="size-4" />}>
              Create Your First Meal
            </Button>
          }
        />
      </div>
    );
  }
  if (!results.length) return <EmptyState title={`No meals match “${query.trim()}”`} />;

  return (
    <>
      <p className="px-1 text-[13px] text-muted">Tap a meal to edit, duplicate or delete it.</p>
      <ul className="grid gap-2.5">
        {results.map((m) => (
          <MealCard
            key={m.id}
            meal={m}
            onOpen={() => openSheet({ kind: "mealForm", mealId: m.id })}
            action={
              <Button size="sm" variant="soft" onClick={() => openSheet({ kind: "addMeal", date: todayISO(), mealId: m.id })} aria-label={`Log ${m.name}`} icon={<Plus className="size-4" aria-hidden />}>
                Log
              </Button>
            }
          />
        ))}
      </ul>
    </>
  );
}
