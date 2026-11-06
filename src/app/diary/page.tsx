"use client";

import { Copy } from "lucide-react";
import { calculateDailyTotals } from "@/lib/nutrition";
import { NutritionSummary } from "@/components/dashboard/NutritionSummary";
import { WinsCard } from "@/components/dashboard/WinsCard";
import { todayISO } from "@/lib/date";
import { DateNavigator } from "@/components/diary/DateNavigator";
import { DiaryMeals } from "@/components/diary/DiaryMeals";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { useAppData, useCurrentUser } from "@/state/AppDataProvider";
import { useUI } from "@/state/UIProvider";

export default function DiaryPage() {
  const user = useCurrentUser();
  const { diaryDate, setDiaryDate, entriesForDate } = useAppData();
  const { openSheet } = useUI();
  const entries = entriesForDate(diaryDate);
  const totals = calculateDailyTotals(entries);

  return (
    <>
      <PageHeader
        title="Diary"
        action={
          entries.length > 0 && (
            <Button variant="secondary" size="sm" onClick={() => openSheet({ kind: "copy", date: diaryDate })} icon={<Copy className="size-4" aria-hidden />}>
              Copy day
            </Button>
          )
        }
      />
      <div className="grid gap-3">
        <DateNavigator date={diaryDate} onChange={setDiaryDate} />
        <NutritionSummary goals={user} consumed={totals} compact />
        <WinsCard entries={entries} goals={user} title={diaryDate === todayISO() ? "Today’s wins" : "Wins this day"} isToday={diaryDate >= todayISO()} />
        <DiaryMeals date={diaryDate} entries={entries} />
      </div>
    </>
  );
}
