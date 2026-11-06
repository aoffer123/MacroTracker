"use client";

import {
  HandPalmIcon,
  HandGrabbingIcon,
  ThumbsUpIcon,
  HandFistIcon,
} from "@phosphor-icons/react";
import { useCurrentUser } from "@/state/AppDataProvider";
import { Card } from "@/components/ui/Card";
import { formatCount } from "@/lib/foodEquivalents";

const PORTIONS = [
  {
    name: "Palm",
    macro: "Protein",
    estimate: "About 25g protein",
    examples: "Chicken, fish, tofu, eggs",
    icon: HandPalmIcon,
    bg: "bg-protein-soft",
    ink: "text-protein-ink",
  },
  {
    name: "Cupped hand",
    macro: "Carbs",
    estimate: "About 25g carbs",
    examples: "Rice, oats, pasta, fruit",
    icon: HandGrabbingIcon,
    bg: "bg-carbs-soft",
    ink: "text-carbs-ink",
  },
  {
    name: "Thumb",
    macro: "Fat",
    estimate: "About 10g fat",
    examples: "Nut butter, oils, nuts",
    icon: ThumbsUpIcon,
    bg: "bg-fat-soft",
    ink: "text-fat-ink",
  },
  {
    name: "Fist",
    macro: "Vegetables",
    estimate: "About 1 portion",
    examples: "Broccoli, salad, peppers",
    icon: HandFistIcon,
    bg: "bg-brand-50",
    ink: "text-brand-700",
  },
] as const;

// Round to the nearest half portion, without suggesting food when a goal is zero.
const halfStep = (n: number) =>
  n <= 0 ? 0 : Math.max(0.5, Math.round(n * 2) / 2);

export function PortionGuide() {
  const user = useCurrentUser();
  const MEALS = 3;

  const plan = [
    {
      label: "Protein",
      singular: "palm",
      plural: "palms",
      count: halfStep(user.proteinGoal / MEALS / 25),
      ink: "text-protein-ink",
    },
    {
      label: "Carbs",
      singular: "cupped hand",
      plural: "cupped hands",
      count: halfStep(user.carbGoal / MEALS / 25),
      ink: "text-carbs-ink",
    },
    {
      label: "Fat",
      singular: "thumb",
      plural: "thumbs",
      count: halfStep(user.fatGoal / MEALS / 10),
      ink: "text-fat-ink",
    },
    {
      label: "Vegetables",
      singular: "fist",
      plural: "fists",
      count: 1.5,
      ink: "text-brand-700",
    },
  ];

  return (
    <div className="grid w-full min-w-0 grid-cols-1 gap-3 pb-4">
      <Card className="p-4 sm:p-5">
        <p className="text-[12px] font-semibold uppercase tracking-wide text-brand-700">
          Portion basics
        </p>

        <h2 className="mt-1 text-[20px] font-bold tracking-tight text-ink">
          Portions made simple
        </h2>

        <p className="mt-2 text-[14px] leading-relaxed text-muted">
          Learn how to estimate common serving sizes using simple visual
          references. These are helpful starting points, not exact measurements.
        </p>
      </Card>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {PORTIONS.map((portion) => {
          const Icon = portion.icon;
          return (
            <Card key={portion.name} className="min-w-0 p-3 sm:p-4">
              <div
                className={`flex size-11 items-center justify-center rounded-xl ${portion.bg}`}
              >
                <Icon
                  size={24}
                  weight="duotone"
                  className={portion.ink}
                  aria-hidden="true"
                />
              </div>
              <h3 className="mt-3 text-[15px] font-bold text-ink">
                {portion.name}
              </h3>
              <p className={`mt-0.5 text-[12px] font-semibold ${portion.ink}`}>
                {portion.macro}
              </p>
              <p className="mt-3 text-[13px] font-semibold text-ink">
                {portion.estimate}
              </p>
              <p className="mt-1 text-[12px] leading-snug text-muted">
                {portion.examples}
              </p>
            </Card>
          );
        })}
      </div>

      <Card className="p-4 sm:p-5">
        <h3 className="text-[17px] font-bold text-ink">
          Your estimated portions per meal
        </h3>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">
          Based on your daily targets divided into {MEALS} meals. You can
          distribute portions differently across your day.
        </p>
        <div className="mt-4 divide-y divide-line">
          {plan.map((item) => (
            <div
              key={item.label}
              className="flex min-h-12 items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
            >
              <span className="text-[14px] text-muted">{item.label}</span>
              <span
                className={`tabular text-right text-[14px] font-semibold ${item.ink}`}
              >
                {formatCount(item.count)}{" "}
                {item.count === 1 ? item.singular : item.plural}
              </span>
            </div>
          ))}
        </div>
      </Card>

      <div className="rounded-2xl border border-line bg-surface p-4">
        <h3 className="text-[14px] font-semibold text-ink">
          How to use this guide
        </h3>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">
          Compare a serving to your hand: a palm of protein, a cupped hand of
          cooked carbs, a thumb of added fat, and a fist of vegetables. These
          are visual estimates, not exact macro measurements.
        </p>
        <p className="mt-2 text-[12px] leading-relaxed text-muted">
          Food density, preparation, and hand size vary. Use nutrition labels or
          a food scale when you need precise tracking. The vegetable target is a
          general guide, not calculated from your macro goals.
        </p>
      </div>
    </div>
  );
}
