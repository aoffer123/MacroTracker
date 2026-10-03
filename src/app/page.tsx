"use client";

import Link from "next/link";
import { longDateLabel, todayISO } from "@/lib/date";
import { calculateDailyTotals } from "@/lib/nutrition";
import { NutritionSummary } from "@/components/dashboard/NutritionSummary";
import { QuickActions } from "@/components/dashboard/QuickActions";
import { DiaryMeals } from "@/components/diary/DiaryMeals";
import { PageHeader } from "@/components/layout/PageHeader";
import { SectionTitle } from "@/components/ui/Card";
import { useAppData, useCurrentUser } from "@/state/AppDataProvider";

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export default function HomePage() {
  const user = useCurrentUser();
  const { entriesForDate, setDiaryDate } = useAppData();
  const today = todayISO();
  const entries = entriesForDate(today);
  const totals = calculateDailyTotals(entries);
  const firstName = user.displayName.split(" ")[0];

  return (
    <>
      <PageHeader eyebrow={longDateLabel(today)} title={`${greeting()}, ${firstName}`} />

      <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr] lg:items-start">
        <NutritionSummary goals={user} consumed={totals} />
        <div className="grid gap-3">
          <QuickActions date={today} />
          <p className="hidden rounded-3xl bg-surface p-4 text-sm text-muted shadow-card lg:block">
            Tip: tap any logged food to change the amount or move it to another meal.
          </p>
        </div>
      </div>

      <SectionTitle
        action={
          <Link href="/diary" onClick={() => setDiaryDate(today)} className="rounded-lg px-1 text-[13px] font-semibold text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-brand-500">
            Open diary
          </Link>
        }
      >
        Today’s meals
      </SectionTitle>
      <DiaryMeals date={today} entries={entries} />
    </>
  );
}
