"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowCounterClockwiseIcon,
  CheckCircleIcon,
  CaretDownIcon,
  HeartIcon,
} from "@phosphor-icons/react";
import { readJSON, writeFlag } from "@/lib/flags";
import {
  ACTIVITY_LEVELS,
  GOALS,
  calculateMacroPlan,
  checkAnswers,
  type Activity,
  type Goal,
  type MacroPlan,
  type QuizAnswers,
  type Sex,
} from "@/lib/macroCalculator";
import { formatCalories } from "@/lib/nutrition";
import { parseNumber } from "@/lib/validation";
import { useAppData, useCurrentUser } from "@/state/AppDataProvider";
import { useUI } from "@/state/UIProvider";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { NumberField } from "@/components/ui/Field";
import { ProgressBar } from "@/components/ui/Progress";
import { cn } from "@/components/ui/cn";

interface Draft {
  sex: Sex;
  age: string;
  heightFt: string;
  heightIn: string;
  weightLb: string;
  activity: Activity;
  goal: Goal;
}

/** Store numeric values in the database and strings only in the editable form. */
function draftToAnswers(draft: Draft): Partial<QuizAnswers> {
  return {
    sex: draft.sex,
    age: parseNumber(draft.age) ?? undefined,
    heightFt: parseNumber(draft.heightFt) ?? undefined,
    heightIn: parseNumber(draft.heightIn) ?? 0,
    weightLb: parseNumber(draft.weightLb) ?? undefined,
    activity: draft.activity,
    goal: draft.goal,
  };
}

function answersToDraft(answers: QuizAnswers): Draft {
  return {
    sex: answers.sex,
    age: String(answers.age),
    heightFt: String(answers.heightFt),
    heightIn: String(answers.heightIn),
    weightLb: String(answers.weightLb),
    activity: answers.activity,
    goal: answers.goal,
  };
}

const STEPS = ["About you", "Your body", "Your activity", "Your goal"] as const;

function ChoiceList<T extends string>({
  name,
  value,
  options,
  onChange,
}: {
  name: string;
  value: T;
  options: Array<{ value: T; label: string; hint?: string }>;
  onChange: (next: T) => void;
}) {
  return (
    <fieldset className="grid gap-2">
      <legend className="sr-only">{name}</legend>
      {options.map((option) => (
        <label
          key={option.value}
          className={cn(
            "flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border px-3.5 py-3 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-500",
            value === option.value
              ? "border-brand-500 bg-brand-50"
              : "border-line bg-surface hover:bg-canvas",
          )}
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
            className="sr-only"
          />
          <span
            aria-hidden="true"
            className={cn(
              "flex size-5 shrink-0 items-center justify-center rounded-full border-2",
              value === option.value ? "border-brand-600" : "border-faint",
            )}
          >
            {value === option.value && (
              <span className="size-2.5 rounded-full bg-brand-600" />
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[14px] font-semibold text-ink">
              {option.label}
            </span>
            {option.hint && (
              <span className="mt-0.5 block text-[12px] leading-relaxed text-muted">
                {option.hint}
              </span>
            )}
          </span>
        </label>
      ))}
    </fieldset>
  );
}

export function MacroQuiz() {
  const user = useCurrentUser();
  const {
    macroQuiz,
    saveMacroQuizResult,
    markMacroQuizApplied,
    updateProfile,
  } = useAppData();
  const { showToast } = useUI();

  const [draft, setDraft] = useState<Draft>(() => {
    if (macroQuiz) return answersToDraft(macroQuiz.answers);
    // Read any answers saved by the older, browser-only quiz implementation.
    const saved = readJSON<Draft>(user.id, "quiz-answers");
    return {
      sex: saved?.sex ?? "female",
      age: saved?.age ?? "",
      heightFt: saved?.heightFt ?? "",
      heightIn: saved?.heightIn ?? "",
      weightLb: saved?.weightLb ?? (user.weight ? String(user.weight) : ""),
      activity: saved?.activity ?? "light",
      goal: saved?.goal ?? "maintain",
    };
  });

  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<
    Partial<Record<keyof QuizAnswers, string>>
  >({});
  const [editing, setEditing] = useState(!macroQuiz);
  const [saving, setSaving] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const legacyChecked = useRef(false);

  // One-time import of previous browser-only quiz answers. New submissions
  // use the repository; they are no longer saved only in localStorage.
  useEffect(() => {
    if (macroQuiz || legacyChecked.current) return;
    legacyChecked.current = true;
    const legacy = readJSON<Draft>(user.id, "quiz-answers");
    if (!legacy) return;
    const restored = draftToAnswers(legacy);
    if (checkAnswers(restored).length) return;
    const complete = restored as QuizAnswers;
    void saveMacroQuizResult(complete, calculateMacroPlan(complete))
      .then(() => setEditing(false))
      .catch(() => {
        // Existing answers remain in the form if migration couldn't save.
      });
  }, [macroQuiz, saveMacroQuizResult, user.id]);

  const plan = editing ? null : (macroQuiz?.result ?? null);
  const goalsSaved =
    plan !== null &&
    user.calorieGoal === plan.calories &&
    user.proteinGoal === plan.protein &&
    user.carbGoal === plan.carbs &&
    user.fatGoal === plan.fat;

  const set =
    <K extends keyof Draft>(key: K) =>
    (value: Draft[K]) =>
      setDraft((previous) => ({ ...previous, [key]: value }));

  const answers = (): Partial<QuizAnswers> => draftToAnswers(draft);

  const fieldsFor = (current: number): Array<keyof QuizAnswers> =>
    current === 0
      ? ["age"]
      : current === 1
        ? ["heightFt", "heightIn", "weightLb"]
        : [];

  const next = async () => {
    const problems = checkAnswers(answers()).filter((problem) =>
      fieldsFor(step).includes(problem.field as keyof QuizAnswers),
    );
    const nextErrors = Object.fromEntries(
      problems.map((problem) => [problem.field, problem.message]),
    );
    setErrors(nextErrors);
    if (problems.length) return;

    if (step < STEPS.length - 1) {
      setStep((current) => current + 1);
      return;
    }

    const allProblems = checkAnswers(answers());
    if (allProblems.length) {
      setErrors(
        Object.fromEntries(
          allProblems.map((problem) => [problem.field, problem.message]),
        ),
      );
      const firstField = allProblems[0].field;
      setStep(
        firstField === "age" || firstField === "sex"
          ? 0
          : firstField === "heightFt" ||
              firstField === "heightIn" ||
              firstField === "weightLb"
            ? 1
            : firstField === "activity"
              ? 2
              : 3,
      );
      return;
    }

    const complete = answers() as QuizAnswers;
    setCalculating(true);
    try {
      await saveMacroQuizResult(complete, calculateMacroPlan(complete));
      setEditing(false);
    } catch {
      // The provider reports errors. Keep the form open if saving fails.
    } finally {
      setCalculating(false);
    }
  };

  const apply = async () => {
    if (!plan || !macroQuiz) return;
    setSaving(true);
    try {
      await updateProfile({
        calorieGoal: plan.calories,
        proteinGoal: plan.protein,
        carbGoal: plan.carbs,
        fatGoal: plan.fat,
        weight: macroQuiz.answers.weightLb,
      });
      // The active goals are saved in Profile; separately record when the
      // recommendation was last applied. The button derives status from Profile.
      try {
        await markMacroQuizApplied();
      } catch {
        // Profile may have saved even if this optional timestamp failed.
      }
      writeFlag(user.id, "quiz");
      showToast("Your new macro goals have been saved");
    } catch {
      // updateProfile already handles error notifications.
    } finally {
      setSaving(false);
    }
  };

  const restart = () => {
    if (macroQuiz) setDraft(answersToDraft(macroQuiz.answers));
    setStep(0);
    setErrors({});
    setEditing(true);
  };

  const safety = (
    <div className="flex items-start gap-2.5 rounded-2xl border border-line bg-surface px-3 py-3">
      <HeartIcon
        size={19}
        weight="duotone"
        className="mt-0.5 shrink-0 text-brand-600"
        aria-hidden="true"
      />
      <p className="text-[12px] leading-relaxed text-muted">
        These are estimates for generally healthy adults, not medical advice.
        Ask your clinician before changing your nutrition plan if you're
        pregnant, breastfeeding, have diabetes or kidney disease, or have a
        history of disordered eating.
      </p>
    </div>
  );

  if (plan) {
    const tiles = [
      {
        name: "Protein",
        grams: plan.protein,
        per: 4,
        soft: "var(--color-protein-soft)",
        ink: "text-protein-ink",
      },
      {
        name: "Carbs",
        grams: plan.carbs,
        per: 4,
        soft: "var(--color-carbs-soft)",
        ink: "text-carbs-ink",
      },
      {
        name: "Fat",
        grams: plan.fat,
        per: 9,
        soft: "var(--color-fat-soft)",
        ink: "text-fat-ink",
      },
    ];

    return (
      <div className="grid gap-3 pb-4">
        <Card className="p-4 sm:p-5">
          <div className="flex items-center gap-2 text-brand-700">
            <CheckCircleIcon size={22} weight="duotone" aria-hidden="true" />
            <p className="text-[13px] font-semibold">
              {goalsSaved
                ? "Your saved macro goals"
                : "Your suggested starting goals"}
            </p>
          </div>
          <p className="tabular mt-3 text-[42px] font-bold leading-none tracking-tight text-ink">
            {formatCalories(plan.calories)}
          </p>
          <p className="mt-1 text-[13px] text-muted">calories per day</p>
          {macroQuiz?.answers.goal === "recomp" && (
            <p className="mt-2 text-[13px] leading-relaxed text-muted">
              This goal starts near estimated maintenance calories with higher
              protein to support resistance training. Your weight may stay
              similar as your body composition changes.
            </p>
          )}

          <div className="mt-4 grid grid-cols-3 gap-2">
            {tiles.map((tile) => (
              <div
                key={tile.name}
                className="min-w-0 rounded-2xl px-2 py-3 text-center"
                style={{ backgroundColor: tile.soft }}
              >
                <p className={cn("tabular text-[22px] font-bold", tile.ink)}>
                  {tile.grams}
                  <span className="text-[12px]">g</span>
                </p>
                <p className="mt-1 text-[12px] font-semibold text-ink">
                  {tile.name}
                </p>
                <p className="tabular mt-0.5 text-[11px] text-muted">
                  {Math.round(((tile.grams * tile.per) / plan.calories) * 100)}%
                  of calories
                </p>
              </div>
            ))}
          </div>

          <p className="mt-4 text-[13px] leading-relaxed text-muted">
            {goalsSaved ? (
              "These goals are currently active in your diary."
            ) : (
              <>
                Your current goals are {formatCalories(user.calorieGoal)}{" "}
                calories, {user.proteinGoal}g protein, {user.carbGoal}g carbs,
                and {user.fatGoal}g fat.
              </>
            )}
          </p>
          <div className="mt-4 grid gap-2">
            <Button
              size="lg"
              block
              onClick={apply}
              disabled={saving || goalsSaved}
            >
              {saving
                ? "Saving..."
                : goalsSaved
                  ? "Goals saved"
                  : "Use these goals"}
            </Button>
            <Button
              variant="ghost"
              block
              onClick={restart}
              icon={<ArrowCounterClockwiseIcon size={17} aria-hidden="true" />}
            >
              Change my answers
            </Button>
          </div>
        </Card>

        <Card className="px-4 py-2 rounded-xl">
          <details className="group">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 font-semibold text-ink focus-visible:outline-2 focus-visible:outline-brand-500 [&::-webkit-details-marker]:hidden">
              <span>How were these calculated?</span>

              <CaretDownIcon
                size={18}
                className="shrink-0 text-muted transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>

            <div className="grid gap-4 border-t border-line pt-4">
              {/* Step 1: Maintenance calories */}
              <div>
                <h3 className="text-[14px] font-semibold text-ink">
                  1. Estimate your daily calorie needs
                </h3>

                <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                  We use your age, height, weight, and activity level to
                  estimate how many calories your body needs each day.
                </p>

                <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-canvas px-3 py-2.5">
                  <span className="text-[13px] text-muted">
                    Estimated maintenance
                  </span>

                  <span className="tabular text-[14px] font-bold text-ink">
                    {formatCalories(plan.maintenance)} cal
                  </span>
                </div>

                <p className="mt-2 text-[12px] leading-relaxed text-muted">
                  Maintenance means approximately how much you would eat to keep
                  your current weight.
                </p>
              </div>

              <div className="border-t border-line" />

              {/* Step 2: Goal adjustment */}
              <div>
                <h3 className="text-[14px] font-semibold text-ink">
                  2. Adjust for your goal
                </h3>

                <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                  {macroQuiz?.answers.goal === "lose"
                    ? "For weight loss, we reduce your estimated daily calories to create a moderate deficit."
                    : macroQuiz?.answers.goal === "gain"
                      ? "For weight gain, we add a small amount of calories to help support muscle growth."
                      : macroQuiz?.answers.goal === "recomp"
                        ? "For body recomposition, we start near maintenance calories and emphasize protein to support muscle growth and recovery."
                        : "For weight maintenance, we keep your calorie target near the amount your body is estimated to use each day."}
                </p>

                <div className="mt-3 rounded-xl bg-brand-50 px-3 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[13px] font-medium text-brand-700">
                      Your daily calorie goal
                    </span>

                    <span className="tabular text-[18px] font-bold text-brand-700">
                      {formatCalories(plan.calories)} cal
                    </span>
                  </div>
                </div>

                {plan.floored && (
                  <p className="mt-2 text-[12px] leading-relaxed text-muted">
                    The calculator's minimum calorie limit was applied to this
                    estimate.
                  </p>
                )}
              </div>

              <div className="border-t border-line" />

              {/* Step 3: Macro targets */}
              <div>
                <h3 className="text-[14px] font-semibold text-ink">
                  3. Divide your calories into macros
                </h3>

                <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                  Next, we estimate how much protein, carbs, and fat to aim for
                  based on your body weight and calorie target.
                </p>

                <div className="mt-3 grid gap-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[13px] font-semibold text-protein-ink">
                        Protein
                      </p>
                      <p className="text-[12px] text-muted">
                        Based on your weight and goal
                      </p>
                    </div>

                    <span className="tabular text-[14px] font-bold text-protein-ink">
                      {plan.protein}g
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[13px] font-semibold text-fat-ink">
                        Fat
                      </p>
                      <p className="text-[12px] text-muted">
                        About {plan.fatPercent}% of daily calories
                      </p>
                    </div>

                    <span className="tabular text-[14px] font-bold text-fat-ink">
                      {plan.fat}g
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[13px] font-semibold text-carbs-ink">
                        Carbs
                      </p>
                      <p className="text-[12px] text-muted">
                        Fill the remaining calories
                      </p>
                    </div>

                    <span className="tabular text-[14px] font-bold text-carbs-ink">
                      {plan.carbs}g
                    </span>
                  </div>
                </div>
              </div>

              <p className="border-t border-line py-3 text-[12px] leading-relaxed text-muted">
                These are starting estimates. Actual calorie needs vary, and
                macro totals may differ slightly because values are rounded.
              </p>
            </div>
          </details>
        </Card>

        {safety}
      </div>
    );
  }

  return (
    <div className="grid gap-3 pb-4">
      <Card className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wide text-brand-700">
              Step {step + 1} of {STEPS.length}
            </p>
            <h2 className="mt-1 text-[19px] font-bold text-ink">
              {STEPS[step]}
            </h2>
          </div>
          <p className="text-[12px] text-muted">About 2 minutes</p>
        </div>
        <ProgressBar
          className="mt-3"
          value={(step + 1) / STEPS.length}
          color="var(--color-brand-500)"
          track="var(--color-brand-50)"
          label={`Step ${step + 1} of ${STEPS.length}`}
        />

        <form
          noValidate
          className="mt-5 grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            void next();
          }}
        >
          {step === 0 && (
            <>
              <div>
                <p className="mb-2 text-[14px] font-medium text-ink">
                  Sex used for the calorie estimate
                </p>
                <ChoiceList
                  name="Sex for calorie estimate"
                  value={draft.sex}
                  onChange={set("sex")}
                  options={[
                    { value: "female", label: "Female" },
                    { value: "male", label: "Male" },
                    {
                      value: "unspecified",
                      label: "Prefer not to say",
                      hint: "Uses an in-between estimate",
                    },
                  ]}
                />
              </div>
              <NumberField
                label="Age"
                integer
                suffix="yrs"
                value={draft.age}
                onValueChange={set("age")}
                error={errors.age}
                data-autofocus=""
              />
            </>
          )}

          {step === 1 && (
            <>
              <fieldset>
                <legend className="mb-2 text-[14px] font-medium text-ink">
                  Height
                </legend>
                <div className="grid grid-cols-2 gap-2">
                  <NumberField
                    label="Feet"
                    hideLabel
                    integer
                    suffix="ft"
                    placeholder="5"
                    value={draft.heightFt}
                    onValueChange={set("heightFt")}
                    error={errors.heightFt}
                  />
                  <NumberField
                    label="Inches"
                    hideLabel
                    integer
                    suffix="in"
                    placeholder="6"
                    value={draft.heightIn}
                    onValueChange={set("heightIn")}
                    error={errors.heightIn}
                  />
                </div>
              </fieldset>
              <NumberField
                label="Current weight"
                suffix="lb"
                value={draft.weightLb}
                onValueChange={set("weightLb")}
                error={errors.weightLb}
                hint="Use your current weight, not your target weight."
              />
            </>
          )}

          {step === 2 && (
            <div>
              <p className="mb-2 text-[14px] font-medium text-ink">
                How active is your usual week?
              </p>
              <ChoiceList
                name="Activity level"
                value={draft.activity}
                onChange={set("activity")}
                options={(Object.keys(ACTIVITY_LEVELS) as Activity[]).map(
                  (key) => ({
                    value: key,
                    label: ACTIVITY_LEVELS[key].label,
                    hint: ACTIVITY_LEVELS[key].hint,
                  }),
                )}
              />
            </div>
          )}

          {step === 3 && (
            <div>
              <p className="mb-2 text-[14px] font-medium text-ink">
                What are you working toward?
              </p>
              <ChoiceList
                name="Goal"
                value={draft.goal}
                onChange={set("goal")}
                options={(Object.keys(GOALS) as Goal[]).map((key) => ({
                  value: key,
                  label: GOALS[key].label,
                  hint: GOALS[key].hint,
                }))}
              />
            </div>
          )}

          <div className="flex gap-2 border-t border-line pt-4">
            {step > 0 && (
              <Button
                type="button"
                variant="secondary"
                size="lg"
                onClick={() => setStep((current) => current - 1)}
                icon={<ArrowLeftIcon size={17} aria-hidden="true" />}
              >
                Back
              </Button>
            )}
            <Button type="submit" size="lg" block disabled={calculating}>
              {calculating
                ? "Saving result..."
                : step === STEPS.length - 1
                  ? "See my macro goals"
                  : "Continue"}
              {step < STEPS.length - 1 && (
                <ArrowRightIcon size={17} aria-hidden="true" />
              )}
            </Button>
          </div>
        </form>
      </Card>
      {safety}
    </div>
  );
}
