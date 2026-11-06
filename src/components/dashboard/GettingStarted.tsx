"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, ChevronRight, X } from "lucide-react";
import { CATALOG_NAMES } from "@/lib/foodCatalog";
import { readFlag, writeFlag } from "@/lib/flags";
import { STARTER_FOODS } from "@/lib/storage/seed";
import { firstWeekChecklist, type ChecklistStepId } from "@/lib/wins";
import { todayISO } from "@/lib/date";
import { useAppData, useCurrentUser } from "@/state/AppDataProvider";
import { useUI } from "@/state/UIProvider";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/Progress";
import { cn } from "@/components/ui/cn";

const BUILT_IN = new Set([...CATALOG_NAMES, ...STARTER_FOODS.map((f) => f.name.toLowerCase())]);

function useFlags(userId: string) {
  const read = () => ({
    quiz: readFlag(userId, "quiz"),
    learn: readFlag(userId, "learn"),
    create: readFlag(userId, "create"),
    hidden: readFlag(userId, "checklist-hidden"),
  });
  const [flags, setFlags] = useState({ quiz: false, learn: false, create: false, hidden: true });
  useEffect(() => {
    // Flags live in this browser's storage, so read them after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFlags(read());
    const onChange = () => setFlags(read());
    window.addEventListener("plateful:flags", onChange);
    return () => window.removeEventListener("plateful:flags", onChange);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);
  return flags;
}

/** First-week checklist on Home. Hides itself once everything's done, or when dismissed. */
export function GettingStarted() {
  const user = useCurrentUser();
  const { entries, foods, meals } = useAppData();
  const { openSheet } = useUI();
  const flags = useFlags(user.id);
  const steps = firstWeekChecklist({ flags, entries, foods, meals, builtInNames: BUILT_IN });
  const done = steps.filter((s) => s.done).length;
  const allDone = done === steps.length;

  if (flags.hidden) return null;

  const action = (id: ChecklistStepId): { href: string } | { onClick: () => void } => {
    switch (id) {
      case "quiz":
        return { href: "/learn#quiz" };
      case "learn":
        return { href: "/learn" };
      case "log":
        return { onClick: () => openSheet({ kind: "addFood", date: todayISO() }) };
      case "create":
        return { onClick: () => openSheet({ kind: "foodForm" }) };
      case "meal":
        return { onClick: () => openSheet({ kind: "mealForm" }) };
    }
  };

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold">{allDone ? "You’re all set up! 🎉" : "Your first week"}</h2>
          <p className="text-[13px] text-muted">{allDone ? "You know the basics now. Proud of you!" : "Five small steps to feel at home."}</p>
        </div>
        <button
          type="button"
          onClick={() => writeFlag(user.id, "checklist-hidden")}
          aria-label="Hide this checklist"
          title="Hide"
          className="-mr-2 -mt-1 inline-flex size-10 items-center justify-center rounded-full text-muted hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand-500"
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <ProgressBar value={done / steps.length} color="var(--color-brand-500)" track="var(--color-brand-50)" label={`${done} of ${steps.length} steps done`} />
        <span className="tabular shrink-0 text-[13px] font-semibold text-brand-700">
          {done}/{steps.length}
        </span>
      </div>

      <ol className="mt-3 grid gap-1.5">
        {steps.map((s) => {
          const a = action(s.id);
          const body = (
            <>
              <span
                aria-hidden
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full border-2",
                  s.done ? "border-brand-500 bg-brand-500 text-white" : "border-line bg-surface",
                )}
              >
                {s.done && <Check className="size-3.5" strokeWidth={3} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className={cn("block text-[14px] font-semibold", s.done && "text-muted line-through decoration-2")}>{s.label}</span>
                {!s.done && <span className="block text-[12px] text-muted">{s.hint}</span>}
              </span>
              {!s.done && <ChevronRight className="size-4 shrink-0 text-faint" aria-hidden />}
              <span className="sr-only">{s.done ? "(done)" : "(to do)"}</span>
            </>
          );
          const cls = "flex min-h-11 w-full items-center gap-3 rounded-2xl px-2 py-1.5 text-left hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand-500";
          return (
            <li key={s.id}>
              {s.done ? (
                <div className={cn(cls, "hover:bg-transparent")}>{body}</div>
              ) : "href" in a ? (
                <Link href={a.href} className={cls}>
                  {body}
                </Link>
              ) : (
                <button type="button" onClick={a.onClick} className={cls}>
                  {body}
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
