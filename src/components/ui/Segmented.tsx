"use client";

import { useId } from "react";
import { cn } from "./cn";

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
  className?: string;
}

/** Accessible radio group styled as a segmented control. Arrow keys move selection. */
export function Segmented<T extends string>({ label, value, options, onChange, className }: SegmentedProps<T>) {
  const name = useId();
  return (
    <fieldset className={cn("min-w-0", className)}>
      <legend className="sr-only">{label}</legend>
      <div className="grid gap-1 rounded-2xl bg-line/60 p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
        {options.map((o) => {
          const checked = o.value === value;
          return (
            <label
              key={o.value}
              className={cn(
                "relative flex h-10 cursor-pointer items-center justify-center rounded-xl text-[14px] font-semibold transition-all",
                "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-500",
                checked ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink",
              )}
            >
              <input type="radio" name={name} value={o.value} checked={checked} onChange={() => onChange(o.value)} className="sr-only" />
              <span className="truncate px-1">{o.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
