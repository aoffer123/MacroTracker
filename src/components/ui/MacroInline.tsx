import { formatGrams } from "@/lib/nutrition";
import type { Nutrition } from "@/lib/types";
import { cn } from "./cn";

/** Compact "P 31 · C 0 · F 3.6" line with color dots. */
export function MacroInline({ n, className }: { n: Pick<Nutrition, "protein" | "carbs" | "fat">; className?: string }) {
  return (
    <span className={cn("tabular inline-flex items-center gap-2.5 text-[12.5px] text-muted", className)}>
      <Dot color="var(--color-protein)" label="Protein" value={n.protein} />
      <Dot color="var(--color-carbs)" label="Carbs" value={n.carbs} />
      <Dot color="var(--color-fat)" label="Fat" value={n.fat} />
    </span>
  );
}

function Dot({ color, label, value }: { color: string; label: string; value: number }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span aria-hidden className="size-1.5 rounded-full" style={{ background: color }} />
      <span className="sr-only">{label}</span>
      <span aria-hidden>{label[0]}</span>
      {formatGrams(value)}g
    </span>
  );
}
