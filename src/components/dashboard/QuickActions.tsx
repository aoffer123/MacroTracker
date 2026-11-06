"use client";

import { BookmarkPlus, PencilLine, Plus, ScanBarcode } from "lucide-react";
import type { ISODate } from "@/lib/types";
import { useUI } from "@/state/UIProvider";

export function QuickActions({ date }: { date: ISODate }) {
  const { openSheet } = useUI();
  const actions = [
    { label: "Add Food", icon: Plus, onClick: () => openSheet({ kind: "addFood", date }), primary: true },
    { label: "Create Food", icon: PencilLine, onClick: () => openSheet({ kind: "foodForm", then: { date } }) },
    { label: "Scan Barcode", icon: ScanBarcode, onClick: () => openSheet({ kind: "scan", then: { date } }) },
    { label: "Add Saved Meal", icon: BookmarkPlus, onClick: () => openSheet({ kind: "addMeal", date }) },
  ];
  return (
    <div className="grid grid-cols-2 gap-2.5 min-[480px]:grid-cols-4 lg:grid-cols-2">
      {actions.map(({ label, icon: Icon, onClick, primary }) => (
        <button
          key={label}
          type="button"
          onClick={onClick}
          className={
            "flex min-h-[84px] flex-col items-center justify-center gap-2 rounded-3xl px-2 text-center text-[13px] font-semibold shadow-card transition-transform active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 " +
            (primary ? "bg-brand-600 text-white" : "bg-surface text-ink")
          }
        >
          <span className={"flex size-9 items-center justify-center rounded-full " + (primary ? "bg-white/20" : "bg-brand-50 text-brand-600")}>
            <Icon className="size-[18px]" aria-hidden />
          </span>
          {label}
        </button>
      ))}
    </div>
  );
}
