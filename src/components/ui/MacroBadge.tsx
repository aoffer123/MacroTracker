import { MACRO_TAG_LABELS, macroTag, type MacroTag } from "@/lib/macroProfile";
import type { Nutrition } from "@/lib/types";
import { cn } from "./cn";

const STYLES: Record<MacroTag, string> = {
  protein: "bg-protein-soft text-protein-ink",
  carbs: "bg-carbs-soft text-carbs-ink",
  fat: "bg-fat-soft text-fat-ink",
  "protein-fat": "bg-protein-soft text-protein-ink",
  balanced: "bg-brand-50 text-brand-700",
  light: "bg-canvas text-muted",
};

/** Small pill like "Protein-rich" so beginners learn which foods are which. */
export function MacroBadge({ n, className }: { n: Pick<Nutrition, "protein" | "carbs" | "fat">; className?: string }) {
  const tag = macroTag(n);
  return (
    <span className={cn("inline-flex h-5 shrink-0 items-center rounded-full px-2 text-[11px] font-semibold", STYLES[tag], className)}>
      {MACRO_TAG_LABELS[tag]}
    </span>
  );
}
