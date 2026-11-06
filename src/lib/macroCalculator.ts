/**
 * Starting-point macro goals from a short quiz.
 *
 * Calories: Mifflin-St Jeor resting energy x an activity factor,
 * then an adjustment based on the user's goal.
 *
 * - Lose weight: moderate calorie deficit
 * - Maintain weight: estimated maintenance calories
 * - Build muscle / gain weight: small calorie surplus
 * - Lose fat & build muscle: maintenance with higher protein
 *
 * Protein scales with body weight, fat is approximately 25–30%
 * of calories, and carbs fill the remainder.
 *
 * These are estimates for generally healthy adults,
 * not personalized medical advice.
 */

import { round } from "./nutrition";

export type Sex = "female" | "male" | "unspecified";

export type Activity = "sedentary" | "light" | "moderate" | "very" | "extra";

export type Goal = "lose" | "maintain" | "gain" | "recomp";

export interface QuizAnswers {
  sex: Sex;
  age: number;
  heightFt: number;
  heightIn: number;
  weightLb: number;
  activity: Activity;
  goal: Goal;
}

// --------------------------------------------------
// ACTIVITY LEVELS
// --------------------------------------------------

export const ACTIVITY_LEVELS: Record<
  Activity,
  {
    factor: number;
    label: string;
    hint: string;
  }
> = {
  sedentary: {
    factor: 1.2,
    label: "Mostly sitting",
    hint: "Desk job, little or no exercise",
  },
  light: {
    factor: 1.375,
    label: "Lightly active",
    hint: "Walks or workouts 1 to 3 days a week",
  },
  moderate: {
    factor: 1.55,
    label: "Moderately active",
    hint: "Workouts 3 to 5 days a week",
  },
  very: {
    factor: 1.725,
    label: "Very active",
    hint: "Hard workouts most days, or on your feet all shift",
  },
  extra: {
    factor: 1.9,
    label: "Extra active",
    hint: "Physical job plus training, or athlete-level training",
  },
};

// --------------------------------------------------
// GOALS
// --------------------------------------------------

export const GOALS: Record<
  Goal,
  {
    label: string;
    hint: string;
  }
> = {
  lose: {
    label: "Lose weight",
    hint: "Gradually reduce body weight with a moderate calorie deficit.",
  },
  maintain: {
    label: "Maintain weight",
    hint: "Support your current weight and daily activity.",
  },
  gain: {
    label: "Build muscle / gain weight",
    hint: "Support muscle growth with a small calorie surplus.",
  },
  recomp: {
    label: "Lose fat & build muscle",
    hint: "Focus on reducing body fat while building or maintaining muscle.",
  },
};

// --------------------------------------------------
// CALORIE GUARDRAILS
// --------------------------------------------------

/**
 * Minimum calorie targets used by the calculator.
 *
 * These are app guardrails, not guarantees that
 * a calorie target is appropriate for every person.
 */
export const CALORIE_FLOOR: Record<Sex, number> = {
  female: 1200,
  male: 1500,
  unspecified: 1350,
};

// --------------------------------------------------
// VALIDATION
// --------------------------------------------------

export interface QuizProblem {
  field: keyof QuizAnswers | "general";
  message: string;
}

export function checkAnswers(a: Partial<QuizAnswers>): QuizProblem[] {
  const problems: QuizProblem[] = [];

  // Age
  if (a.age === undefined || !Number.isFinite(a.age)) {
    problems.push({
      field: "age",
      message: "Enter your age.",
    });
  } else if (a.age < 18) {
    problems.push({
      field: "age",
      message:
        "This calculator is made for adults. Teens are still growing, so their needs are best set with a pediatrician or dietitian.",
    });
  } else if (a.age > 100) {
    problems.push({
      field: "age",
      message: "Double-check your age.",
    });
  }

  // Height
  const totalIn = (a.heightFt ?? 0) * 12 + (a.heightIn ?? 0);

  if (!a.heightFt) {
    problems.push({
      field: "heightFt",
      message: "Enter your height.",
    });
  } else if (totalIn < 48 || totalIn > 90) {
    problems.push({
      field: "heightFt",
      message: "Double-check your height.",
    });
  }

  if (a.heightIn !== undefined && (a.heightIn < 0 || a.heightIn >= 12)) {
    problems.push({
      field: "heightIn",
      message: "Inches should be 0 to 11.",
    });
  }

  // Weight
  if (a.weightLb === undefined || !Number.isFinite(a.weightLb)) {
    problems.push({
      field: "weightLb",
      message: "Enter your weight.",
    });
  } else if (a.weightLb < 70 || a.weightLb > 700) {
    problems.push({
      field: "weightLb",
      message: "Double-check your weight.",
    });
  }

  // Validate selections too, including old saved quiz records.
  if (!a.sex || !["female", "male", "unspecified"].includes(a.sex)) {
    problems.push({ field: "sex", message: "Choose a valid option." });
  }
  if (
    !a.activity ||
    !Object.prototype.hasOwnProperty.call(ACTIVITY_LEVELS, a.activity)
  ) {
    problems.push({
      field: "activity",
      message: "Choose a valid activity level.",
    });
  }
  if (!a.goal || !Object.prototype.hasOwnProperty.call(GOALS, a.goal)) {
    problems.push({ field: "goal", message: "Choose a valid goal." });
  }

  return problems;
}

// --------------------------------------------------
// MACRO PLAN TYPES
// --------------------------------------------------

export interface MacroPlan {
  bmr: number;
  maintenance: number;
  calories: number;
  adjustment: number;

  /** True when the calorie floor raised the target. */
  floored: boolean;

  protein: number;
  carbs: number;
  fat: number;

  proteinPerLb: number;
  fatPercent: number;
}

// --------------------------------------------------
// ROUNDING HELPERS
// --------------------------------------------------

const to5 = (n: number) => Math.round(n / 5) * 5;

const to10 = (n: number) => Math.round(n / 10) * 10;

// --------------------------------------------------
// MACRO CALCULATOR
// --------------------------------------------------

export function calculateMacroPlan(a: QuizAnswers): MacroPlan {
  // Convert weight and height to metric.
  const kg = a.weightLb * 0.453592;
  const cm = (a.heightFt * 12 + a.heightIn) * 2.54;

  // Mifflin-St Jeor equation.
  const sexAdj = a.sex === "male" ? 5 : a.sex === "female" ? -161 : -78;

  const bmr = 10 * kg + 6.25 * cm - 5 * a.age + sexAdj;

  // Estimate total daily energy expenditure.
  const maintenance = bmr * ACTIVITY_LEVELS[a.activity].factor;

  // ----------------------------------------------
  // CALORIE ADJUSTMENTS BY GOAL
  // ----------------------------------------------

  let adjustment = 0;

  switch (a.goal) {
    case "lose":
      // Moderate deficit: 15%, capped at 500 cal.
      adjustment = -Math.min(500, maintenance * 0.15);
      break;

    case "maintain":
      // No calorie adjustment.
      adjustment = 0;
      break;

    case "gain":
      // Small surplus: 10%, capped at 300 cal.
      adjustment = Math.min(300, maintenance * 0.1);
      break;

    case "recomp":
      // Start near maintenance.
      // Emphasize protein and resistance training.
      adjustment = 0;
      break;
  }

  // ----------------------------------------------
  // APPLY CALORIE FLOOR
  // ----------------------------------------------

  let calories = maintenance + adjustment;

  const floor = CALORIE_FLOOR[a.sex];
  const floored = calories < floor;

  if (floored) {
    calories = floor;
  }

  calories = to10(calories);

  // ----------------------------------------------
  // PROTEIN TARGET
  // ----------------------------------------------

  /**
   * Starting protein estimates:
   *
   * Lose weight: 0.8 g/lb
   * Maintain:    0.7 g/lb
   * Gain muscle: 0.8 g/lb
   * Recomp:      0.9 g/lb
   *
   * Protein is capped to avoid excessive
   * allocation of daily calories.
   */

  let proteinPerLb: number;

  switch (a.goal) {
    case "maintain":
      proteinPerLb = 0.7;
      break;

    case "recomp":
      proteinPerLb = 0.9;
      break;

    case "lose":
    case "gain":
    default:
      proteinPerLb = 0.8;
      break;
  }

  let protein = proteinPerLb * a.weightLb;

  // Maximum 220g or 35% of calories.
  protein = Math.min(protein, 220, (calories * 0.35) / 4);

  // Minimum 15% of calories.
  protein = Math.max(protein, (calories * 0.15) / 4);

  protein = to5(protein);

  // ----------------------------------------------
  // FAT AND CARBOHYDRATES
  // ----------------------------------------------

  // Start with 30% of calories from fat.
  let fatPercent = 0.3;

  let fat = (calories * fatPercent) / 9;

  // Allocate remaining calories to carbohydrates.
  let carbs = (calories - protein * 4 - fat * 9) / 4;

  // Keep carbohydrates at approximately 30%
  // of calories by reducing fat to 25% if needed.
  if (carbs < (calories * 0.3) / 4) {
    fatPercent = 0.25;

    fat = (calories * fatPercent) / 9;

    carbs = (calories - protein * 4 - fat * 9) / 4;
  }

  // Round fat to the nearest 5 grams.
  const roundedFat = to5(fat);

  // Calculate carbs last, using the remaining calories
  // after rounding protein and fat.
  const roundedCarbs = Math.max(
    0,
    Math.round((calories - protein * 4 - roundedFat * 9) / 4),
  );

  // ----------------------------------------------
  // RETURN CALCULATED PLAN
  // ----------------------------------------------

  return {
    bmr: to10(bmr),
    maintenance: to10(maintenance),
    calories,
    adjustment: to10(adjustment),
    floored,

    protein,
    carbs: roundedCarbs,
    fat: roundedFat,

    proteinPerLb,
    fatPercent: round(fatPercent * 100),
  };
}
