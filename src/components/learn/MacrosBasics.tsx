"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  BarbellIcon,
  CaretDownIcon,
  DropIcon,
  LightningIcon,
} from "@phosphor-icons/react";
import { FOOD_CATALOG } from "@/lib/foodCatalog";
import { writeFlag } from "@/lib/flags";
import { calorieSplit } from "@/lib/macroProfile";
import { formatCalories, formatGrams } from "@/lib/nutrition";
import { formatQuantity } from "@/lib/units";
import { useCurrentUser } from "@/state/AppDataProvider";
import { Card } from "@/components/ui/Card";
import { cn } from "@/components/ui/cn";

const MACROS = [
  {
    key: "protein",
    name: "Protein",
    tagline: "Build and repair",
    icon: BarbellIcon,
    color: "var(--color-protein)",
    soft: "var(--color-protein-soft)",
    ink: "text-protein-ink",
    perGram: 4,
    does: [
      "Helps build and repair muscles and other body tissues.",
      "Supports fullness and recovery after exercise.",
    ],
    foods: ["Chicken", "Fish", "Eggs", "Greek yogurt", "Beans", "Tofu"],
  },
  {
    key: "carbs",
    name: "Carbs",
    tagline: "Fuel your day",
    icon: LightningIcon,
    color: "var(--color-carbs)",
    soft: "var(--color-carbs-soft)",
    ink: "text-carbs-ink",
    perGram: 4,
    does: [
      "Provide energy for everyday activity, your brain, and workouts.",
      "Carbohydrate-rich foods can also provide helpful fiber.",
    ],
    foods: ["Rice", "Bread", "Pasta", "Fruit", "Oats", "Potatoes"],
  },
  {
    key: "fat",
    name: "Fat",
    tagline: "Support your body",
    icon: DropIcon,
    color: "var(--color-fat)",
    soft: "var(--color-fat-soft)",
    ink: "text-fat-ink",
    perGram: 9,
    does: [
      "Helps your body absorb vitamins A, D, E, and K.",
      "Supports hormone production and adds satisfaction to meals.",
    ],
    foods: [
      "Avocado",
      "Nuts",
      "Olive oil",
      "Cheese",
      "Salmon",
      "Peanut butter",
    ],
  },
] as const;

const EXAMPLE_NAMES = [
  "Peanut butter",
  "Greek yogurt, plain nonfat",
  "Banana",
  "Egg, large",
  "Cheddar cheese",
];
const EXAMPLES = EXAMPLE_NAMES.map((name) =>
  FOOD_CATALOG.find((food) => food.name === name),
).filter((food): food is (typeof FOOD_CATALOG)[number] => food !== undefined);

const GLOSSARY = [
  {
    q: "What's a calorie?",
    a: "A calorie is a unit of energy. Your body needs energy for everything from breathing to walking. Food and drinks provide that energy.",
  },
  {
    q: "What's a serving size?",
    a: "It's the amount a nutrition label describes, such as 2 tablespoons or 1 cup. If you eat twice that amount, you typically get twice the listed nutrients. Plateful adjusts the totals when you log a different quantity.",
  },
  {
    q: "What are maintenance calories?",
    a: "An estimate of how many calories your body uses in an average day. The Find My Macro Goals calculator can help estimate a starting target.",
  },
  {
    q: "What's a calorie deficit or surplus?",
    a: "A deficit means eating less energy than you use, which tends to lead to weight loss over time. A surplus means eating more than you use, which tends to lead to weight gain.",
  },
  {
    q: "Why don't my numbers add up exactly?",
    a: "Nutrition labels round values, and fiber can contribute fewer calories than other carbohydrates. Small differences between label calories and macro math are normal.",
  },
  {
    q: "Where do alcohol calories go?",
    a: "Alcohol provides about 7 calories per gram, but it's not one of the three macros. That's why a drink's calories may be higher than the calories calculated from its protein, carbs, and fat.",
  },
  {
    q: "Do I have to hit every number exactly?",
    a: "No. Macro targets are guides, not pass-or-fail tests. Look at overall patterns rather than trying to make every day perfect.",
  },
];

export function MacrosBasics() {
  const user = useCurrentUser();
  const [exampleId, setExampleId] = useState(EXAMPLES[0]?.id ?? "");
  const example = EXAMPLES.find((food) => food.id === exampleId) ?? EXAMPLES[0];

  useEffect(() => {
    writeFlag(user.id, "learn");
  }, [user.id]);

  const split = example ? calorieSplit(example) : null;
  const parts =
    example && split
      ? [
          {
            name: "Protein",
            grams: example.protein,
            per: 4,
            color: "var(--color-protein)",
            share: split.protein,
          },
          {
            name: "Carbs",
            grams: example.carbs,
            per: 4,
            color: "var(--color-carbs)",
            share: split.carbs,
          },
          {
            name: "Fat",
            grams: example.fat,
            per: 9,
            color: "var(--color-fat)",
            share: split.fat,
          },
        ]
      : [];
  const calculatedCalories = parts.reduce(
    (total, part) => total + part.grams * part.per,
    0,
  );

  return (
    <div className="grid w-full min-w-0 grid-cols-1 gap-3 pb-4">
      <Card className="p-4 sm:p-5">
        <p className="text-[12px] font-semibold uppercase tracking-wide text-brand-700">
          The basics
        </p>
        <h2 className="mt-1 text-[20px] font-bold tracking-tight text-ink">
          What are macros?
        </h2>
        <p className="mt-2 text-[14px] leading-relaxed text-muted">
          Macros (macronutrients) are the three main nutrients that give food
          its calories:
          <span className="font-semibold text-ink">
            {" "}
            protein, carbohydrates, and fat.
          </span>{" "}
          Each one does something useful for your body.
        </p>
        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-4">
          {MACROS.map((macro) => {
            const Icon = macro.icon;
            return (
              <div
                key={macro.key}
                className="flex min-w-0 flex-col items-center gap-1.5 text-center"
              >
                <span
                  className="flex size-9 items-center justify-center rounded-xl"
                  style={{ background: macro.soft }}
                >
                  <Icon
                    size={20}
                    weight="duotone"
                    className={macro.ink}
                    aria-hidden="true"
                  />
                </span>
                <span className="text-[12px] font-semibold text-ink">
                  {macro.name}
                </span>
              </div>
            );
          })}
        </div>
      </Card>

      <div className="grid gap-3 lg:grid-cols-3">
        {MACROS.map((macro) => {
          const Icon = macro.icon;
          return (
            <Card key={macro.key} className="p-4">
              <div className="flex items-center gap-3">
                <span
                  className="flex size-11 shrink-0 items-center justify-center rounded-xl"
                  style={{ background: macro.soft }}
                >
                  <Icon
                    size={24}
                    weight="duotone"
                    className={macro.ink}
                    aria-hidden="true"
                  />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-[16px] font-bold text-ink">
                    {macro.name}
                  </h3>
                  <p className="text-[12px] text-muted">{macro.tagline}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className={cn("tabular text-[18px] font-bold", macro.ink)}>
                    {macro.perGram}
                  </p>
                  <p className="text-[11px] text-muted">cal/g</p>
                </div>
              </div>
              <ul className="mt-3 grid gap-2">
                {macro.does.map((description) => (
                  <li
                    key={description}
                    className="flex gap-2 text-[13px] leading-relaxed text-muted"
                  >
                    <span
                      className="mt-2 size-1.5 shrink-0 rounded-full"
                      style={{ background: macro.color }}
                    />
                    <span>{description}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 border-t border-line pt-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                  Common food sources
                </p>
                <p className="mt-1 text-[13px] leading-relaxed text-ink">
                  {macro.foods.join(", ")}
                </p>
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="p-4 sm:p-5">
        <h3 className="text-[17px] font-bold text-ink">
          Where do calories come from?
        </h3>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">
          Choose a food to see how its protein, carbs, and fat contribute to its
          calories.
        </p>

        {example ? (
          <>
            <div
              className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1"
              aria-label="Example foods"
            >
              {EXAMPLES.map((food) => (
                <button
                  key={food.id}
                  type="button"
                  aria-pressed={food.id === exampleId}
                  onClick={() => setExampleId(food.id)}
                  className={cn(
                    "min-h-10 shrink-0 cursor-pointer rounded-full border px-3 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-brand-500",
                    food.id === exampleId
                      ? "border-brand-500 bg-brand-50 text-brand-700"
                      : "border-line bg-surface text-muted hover:bg-canvas hover:text-ink",
                  )}
                >
                  {food.name.split(",")[0]}
                </button>
              ))}
            </div>

            <div className="mt-3 rounded-2xl bg-canvas p-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[14px] font-semibold text-ink">
                    {example.name.split(",")[0]}
                  </p>
                  <p className="text-[12px] text-muted">
                    {formatQuantity(example.servingAmount, example.servingUnit)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="tabular text-[19px] font-bold text-ink">
                    {formatCalories(example.calories)}
                  </p>
                  <p className="text-[11px] text-muted">label calories</p>
                </div>
              </div>
              <div
                className="mt-3 flex h-3 overflow-hidden rounded-full bg-line"
                role="img"
                aria-label={parts
                  .map(
                    (part) => `${part.name}: ${Math.round(part.share * 100)}%`,
                  )
                  .join(", ")}
              >
                {parts.map((part) => (
                  <span
                    key={part.name}
                    style={{
                      width: `${part.share * 100}%`,
                      backgroundColor: part.color,
                    }}
                  />
                ))}
              </div>
              <div className="mt-3 grid gap-2">
                {parts.map((part) => (
                  <div
                    key={part.name}
                    className="flex items-center gap-2 text-[13px]"
                  >
                    <span
                      className="size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: part.color }}
                    />
                    <span className="min-w-0 flex-1 text-ink">{part.name}</span>
                    <span className="tabular text-muted">
                      {formatGrams(part.grams)}g × {part.per}
                    </span>
                    <span className="tabular w-[62px] text-right font-semibold text-ink">
                      {formatCalories(part.grams * part.per)} cal
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex justify-between border-t border-line pt-3 text-[13px] font-semibold text-ink">
                <span>Calories from macros</span>
                <span className="tabular">
                  ≈ {formatCalories(calculatedCalories)} cal
                </span>
              </div>
            </div>
            <p className="mt-3 text-[12px] leading-relaxed text-muted">
              The total may differ slightly from the label because nutrition
              values are rounded and fiber is counted differently.
            </p>
          </>
        ) : (
          <p className="mt-3 text-[13px] text-muted">
            No example foods are currently available.
          </p>
        )}
      </Card>

      <Card className="p-4 sm:p-5">
        <h3 className="text-[17px] font-bold text-ink">Common questions</h3>
        <div className="mt-2 divide-y divide-line">
          {GLOSSARY.map(({ q, a }) => (
            <details key={q} className="group py-1">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-[14px] font-medium text-ink focus-visible:outline-2 focus-visible:outline-brand-500 [&::-webkit-details-marker]:hidden">
                <span>{q}</span>
                <CaretDownIcon
                  size={17}
                  className="shrink-0 text-muted transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <p className="pb-3 text-[13px] leading-relaxed text-muted">{a}</p>
            </details>
          ))}
        </div>
      </Card>

      <Link
        href="/learn#quiz"
        className="flex min-h-14 items-center justify-between gap-3 rounded-2xl bg-brand-600 px-4 py-3 text-[14px] font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
      >
        <span>Ready to find your macro goals?</span>
        <ArrowRightIcon size={20} weight="bold" aria-hidden="true" />
      </Link>
    </div>
  );
}
