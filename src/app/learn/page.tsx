"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BookOpenTextIcon,
  CalculatorIcon,
  HandPalmIcon,
} from "@phosphor-icons/react";

import { MacroQuiz } from "@/components/learn/MacroQuiz";
import { MacrosBasics } from "@/components/learn/MacrosBasics";
import { PortionGuide } from "@/components/learn/PortionGuide";
import { PageHeader } from "@/components/layout/PageHeader";

type Section = "basics" | "quiz" | "portions";

const GUIDES = [
  {
    id: "basics",
    title: "Macros explained",
    description: "Understand protein, carbs, fats, and how calories work.",
    label: "START HERE",
    icon: BookOpenTextIcon,
  },
  {
    id: "quiz",
    title: "Find my macro goals",
    description:
      "Estimate daily calorie and macro targets based on your goals.",
    label: "PERSONALIZED CALCULATOR",
    icon: CalculatorIcon,
  },
  {
    id: "portions",
    title: "Portion guide",
    description: "Learn to estimate food portions without weighing everything.",
    label: "QUICK REFERENCE",
    icon: HandPalmIcon,
  },
] as const;

function sectionFromHash(): Section | null {
  const hash = window.location.hash.replace("#", "");

  return GUIDES.find((g) => g.id === hash)?.id ?? null;
}

export default function LearnPage() {
  const [section, setSection] = useState<Section | null>(null);

  useEffect(() => {
    const sync = () => setSection(sectionFromHash());

    sync();

    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);

    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);

  const navigate = (next: Section | null) => {
    setSection(next);

    const base = window.location.pathname + window.location.search;

    window.history.pushState(null, "", next ? `${base}#${next}` : base);

    window.scrollTo({ top: 0, behavior: "auto" });
  };

  // Individual guide view
  if (section) {
    const guide = GUIDES.find((g) => g.id === section)!;

    return (
      <div className="grid gap-4">
        <button
          type="button"
          onClick={() => navigate(null)}
          className="flex min-h-8 w-fit cursor-pointer items-center gap-2 text-[13px] font-semibold text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-500"
        >
          <ArrowLeftIcon size={18} weight="bold" aria-hidden="true" />
          All guides
        </button>

        <PageHeader eyebrow="NUTRITION GUIDE" title={guide.title} />

        {section === "basics" && <MacrosBasics />}
        {section === "quiz" && <MacroQuiz />}
        {section === "portions" && <PortionGuide />}
      </div>
    );
  }

  // Main learning hub
  return (
    <div className="grid w-full min-w-0 grid-cols-1 gap-3">
      <PageHeader eyebrow="PLATEFUL GUIDES" title="Learn" />

      <p className="-mt-2 text-[14px] leading-relaxed text-muted">
        Everything you need to understand your nutrition and feel confident
        tracking your food.
      </p>

      <div className="grid gap-3">
        {GUIDES.map((guide, index) => {
          const Icon = guide.icon;

          return (
            <button
              key={guide.id}
              type="button"
              onClick={() => navigate(guide.id)}
              className="w-full cursor-pointer rounded-3xl border border-line bg-surface p-4 text-left shadow-card transition-colors hover:border-brand-200 active:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                  <Icon size={25} weight="duotone" aria-hidden="true" />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold tracking-wide text-brand-700">
                    {guide.label}
                  </p>

                  <h2 className="mt-1 text-[16px] font-bold text-ink">
                    {guide.title}
                  </h2>

                  <p className="mt-1 text-[13px] leading-relaxed text-muted">
                    {guide.description}
                  </p>

                  {index === 0 && (
                    <div className="mt-3 flex items-center gap-1.5 text-[13px] font-semibold text-brand-700">
                      Start learning
                      <ArrowRightIcon
                        size={16}
                        weight="bold"
                        aria-hidden="true"
                      />
                    </div>
                  )}
                </div>

                {index !== 0 && (
                  <ArrowRightIcon
                    size={18}
                    className="mt-3 shrink-0 text-faint"
                    aria-hidden="true"
                  />
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
