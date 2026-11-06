"use client";

import Link from "next/link";
import { longDateLabel, todayISO } from "@/lib/date";
import { calculateDailyTotals } from "@/lib/nutrition";
import { GettingStarted } from "@/components/dashboard/GettingStarted";
import { NutritionSummary } from "@/components/dashboard/NutritionSummary";
import { QuickActions } from "@/components/dashboard/QuickActions";
import { WhatsLeftCard } from "@/components/dashboard/WhatsLeftCard";
import { StreakChip, WinsCard } from "@/components/dashboard/WinsCard";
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
  const { entries: allEntries, entriesForDate, setDiaryDate } = useAppData();
  const today = todayISO();
  const entries = entriesForDate(today);
  const totals = calculateDailyTotals(entries);
  const firstName = user.displayName.split(" ")[0];

  return (
    <>
      <PageHeader
        eyebrow={longDateLabel(today)}
        title={`${greeting()}, ${firstName}`}
      />
      <div className="-mt-1 mb-4">
        <StreakChip entries={allEntries} today={today} />
      </div>

      <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr] lg:items-start">
        <div className="grid gap-3">
          <NutritionSummary goals={user} consumed={totals} />
        </div>
      </div>

      <SectionTitle
        action={
          <Link
            href="/diary"
            onClick={() => setDiaryDate(today)}
            className="rounded-lg px-1 text-[13px] font-semibold text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-brand-500"
          >
            Open diary
          </Link>
        }
      >
        Today’s meals
      </SectionTitle>
      <DiaryMeals date={today} entries={entries} />
      <div className="mt-4">
        <WhatsLeftCard goals={user} consumed={totals} />
      </div>
    </>
  );
}
