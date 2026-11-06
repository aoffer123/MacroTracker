"use client";

import { dayWins, loggingStreak, streakMessage, STREAK_MILESTONES } from "@/lib/wins";
import type { DiaryEntry, ISODate, MacroGoals } from "@/lib/types";
import { Card } from "@/components/ui/Card";
import { cn } from "@/components/ui/cn";

/** Small flame pill for the Home header. */
export function StreakChip({ entries, today }: { entries: DiaryEntry[]; today: ISODate }) {
  const s = loggingStreak(entries, today);
  const milestone = s.includesToday && STREAK_MILESTONES.includes(s.days);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold",
        s.days > 0 && s.includesToday ? "bg-pop-soft text-pop-ink" : "bg-surface text-muted shadow-card",
        milestone && "ring-2 ring-pop",
      )}
    >
      <span aria-hidden>{s.days > 0 ? "🔥" : "🌱"}</span>
      {streakMessage(s)}
    </span>
  );
}

/** Today's (or a past day's) little wins. Never shames: an empty day just invites a first log. */
export function WinsCard({ entries, goals, title = "Today’s wins", isToday = true }: { entries: DiaryEntry[]; goals: MacroGoals; title?: string; isToday?: boolean }) {
  const wins = dayWins(entries, goals);
  return (
    <Card className="p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {wins.length > 0 && <span className="text-[12px] font-semibold text-pop-ink">{wins.length} earned</span>}
      </div>
      {wins.length ? (
        <ul className="mt-2.5 flex flex-wrap gap-2">
          {wins.map((w) => (
            <li key={w.id} className="inline-flex items-center gap-1.5 rounded-full bg-pop-soft px-3 py-1.5 text-[13px] font-semibold text-pop-ink">
              <span aria-hidden>{w.emoji}</span>
              {w.label}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1.5 text-[13.5px] text-muted">{isToday ? "Log your first food to start collecting wins ✨" : "Nothing logged this day. That’s okay, every day is a fresh start."}</p>
      )}
    </Card>
  );
}
