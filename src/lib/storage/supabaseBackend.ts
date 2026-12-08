/**
 * Cloud backend: Supabase (Postgres + email/password auth).
 *
 * Tables and security rules live in /supabase/schema.sql. Row-level security
 * makes the database itself refuse any row that isn't the signed-in user's,
 * so the `userId` filters here are a second layer, not the only one.
 */

import { createClient, type AuthError, type PostgrestError, type SupabaseClient, type User as AuthUser } from "@supabase/supabase-js";
import type { MacroPlan, QuizAnswers } from "../macroCalculator";
import type { DiaryEntry, Food, FoodSnapshot, ID, MacroQuizRecord, Meal, MealItem, MealType, Nutrition, User } from "../types";
import { BackendError, type AuthEvent, type CloudAuth, type DataRepository, type SignUpResult, type UserPatch } from "./repository";
import { buildStarterFoods, DEFAULT_GOALS } from "./seed";

// ---------- Row shapes (snake_case, as stored) ----------
interface ProfileRow {
  id: string;
  display_name: string;
  calorie_goal: number;
  protein_goal: number;
  carb_goal: number;
  fat_goal: number;
  weight: number | null;
  target_weight: number | null;
  created_at: string;
}
interface MacroQuizRow {
  user_id: string;
  answers: QuizAnswers;
  result: MacroPlan;
  calculated_at: string;
  applied_at: string | null;
}
interface FoodRow {
  id: string;
  user_id: string;
  name: string;
  serving_amount: number;
  serving_unit: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  calories_manual: boolean;
  created_at: string;
  updated_at: string;
}
interface MealRow {
  id: string;
  user_id: string;
  name: string;
  items: MealItem[];
  servings: number;
  created_at: string;
  updated_at: string;
}
interface EntryRow {
  id: string;
  user_id: string;
  date: string;
  meal_type: MealType;
  food_id: string | null;
  food: FoodSnapshot;
  quantity: number;
  unit: string;
  nutrition: Nutrition;
  created_at: string;
  meal_group_id: string | null;
  meal_name: string | null;
  meal_servings: number | null;
  source_meal_id: string | null;
}

// ---------- Mapping ----------
const toUser = (p: ProfileRow, email: string): User => ({
  id: p.id,
  username: email,
  displayName: p.display_name || email.split("@")[0],
  calorieGoal: p.calorie_goal,
  proteinGoal: p.protein_goal,
  carbGoal: p.carb_goal,
  fatGoal: p.fat_goal,
  weight: p.weight ?? undefined,
  targetWeight: p.target_weight ?? undefined,
  createdAt: p.created_at,
});

const toFood = (r: FoodRow): Food => ({
  id: r.id,
  userId: r.user_id,
  name: r.name,
  servingAmount: r.serving_amount,
  servingUnit: r.serving_unit,
  calories: r.calories,
  protein: r.protein,
  carbs: r.carbs,
  fat: r.fat,
  caloriesManual: r.calories_manual,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});
const fromFood = (f: Food): FoodRow => ({
  id: f.id,
  user_id: f.userId,
  name: f.name,
  serving_amount: f.servingAmount,
  serving_unit: f.servingUnit,
  calories: f.calories,
  protein: f.protein,
  carbs: f.carbs,
  fat: f.fat,
  calories_manual: f.caloriesManual,
  created_at: f.createdAt,
  updated_at: f.updatedAt,
});

const toMeal = (r: MealRow): Meal => ({ id: r.id, userId: r.user_id, name: r.name, items: r.items ?? [], servings: r.servings ?? 1, createdAt: r.created_at, updatedAt: r.updated_at });
const fromMeal = (m: Meal): MealRow => ({ id: m.id, user_id: m.userId, name: m.name, items: m.items, servings: m.servings ?? 1, created_at: m.createdAt, updated_at: m.updatedAt });

const toEntry = (r: EntryRow): DiaryEntry => ({
  id: r.id,
  userId: r.user_id,
  date: r.date,
  mealType: r.meal_type,
  foodId: r.food_id,
  food: r.food,
  quantity: r.quantity,
  unit: r.unit,
  nutrition: r.nutrition,
  createdAt: r.created_at,
  mealGroup: r.meal_group_id && r.meal_name && r.meal_servings && r.meal_servings > 0
    ? { id: r.meal_group_id, name: r.meal_name, servings: r.meal_servings, sourceMealId: r.source_meal_id }
    : undefined,
});
const fromEntry = (e: DiaryEntry): EntryRow => ({
  id: e.id,
  user_id: e.userId,
  date: e.date,
  meal_type: e.mealType,
  food_id: e.foodId,
  food: e.food,
  quantity: e.quantity,
  unit: e.unit,
  nutrition: e.nutrition,
  created_at: e.createdAt,
  meal_group_id: e.mealGroup?.id ?? null,
  meal_name: e.mealGroup?.name ?? null,
  meal_servings: e.mealGroup?.servings ?? null,
  source_meal_id: e.mealGroup?.sourceMealId ?? null,
});

const toMacroQuizRecord = (r: MacroQuizRow): MacroQuizRecord => ({
  userId: r.user_id,
  answers: r.answers,
  result: r.result,
  calculatedAt: r.calculated_at,
  appliedAt: r.applied_at,
});
const fromMacroQuizRecord = (r: MacroQuizRecord): MacroQuizRow => ({
  user_id: r.userId,
  answers: r.answers,
  result: r.result,
  calculated_at: r.calculatedAt,
  applied_at: r.appliedAt,
});

// ---------- Friendly errors ----------
function friendly(err: AuthError | PostgrestError | Error | null | undefined, fallback = "Something went wrong. Please try again."): BackendError {
  const msg = err?.message ?? "";
  const lower = msg.toLowerCase();
  if (lower.includes("failed to fetch") || lower.includes("network")) return new BackendError("Can’t reach the server. Check your internet connection and try again.");
  if (lower.includes("invalid login credentials")) return new BackendError("That email and password don’t match.");
  if (lower.includes("email not confirmed")) return new BackendError("Please confirm your email first. Check your inbox for the link.");
  if (lower.includes("already registered") || lower.includes("already been registered")) return new BackendError("An account with this email already exists. Try logging in instead.");
  if (lower.includes("password should be") || lower.includes("weak password")) return new BackendError("Please choose a stronger password (at least 6 characters).");
  if (lower.includes("rate limit") || lower.includes("too many")) return new BackendError("Too many tries in a row. Please wait a minute and try again.");
  if (lower.includes("unable to validate email") || lower.includes("invalid email")) return new BackendError("That email address doesn’t look right.");
  if (lower.includes("row-level security")) return new BackendError("That item belongs to another account.");
  if (lower.includes("jwt") || lower.includes("session")) return new BackendError("Your session expired. Please log in again.");
  return new BackendError(msg || fallback);
}

const PAGE = 1000;

export class SupabaseBackend implements DataRepository, CloudAuth {
  readonly mode = "cloud" as const;
  private client: SupabaseClient;
  private email = "";
  private recoveryLink: boolean;

  constructor(url: string, key: string) {
    // Read before Supabase consumes the link and cleans up the URL.
    const href = typeof window === "undefined" ? "" : window.location.hash + window.location.search;
    this.recoveryLink = href.includes("type=recovery");
    this.client = createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
  }

  // ---------- Auth ----------
  async getCurrentUser(): Promise<User | null> {
    const { data, error } = await this.client.auth.getSession();
    if (error) throw friendly(error);
    if (!data.session) return null;
    return this.ensureProfile(data.session.user);
  }

  private pendingProfile: { userId: string; promise: Promise<User> } | null = null;

  /** Loads the profile row, creating it (plus starter foods) on first sign-in. */
  private ensureProfile(authUser: AuthUser): Promise<User> {
    // Sign-in and the auth listener can ask at the same moment; share one request.
    if (this.pendingProfile?.userId === authUser.id) return this.pendingProfile.promise;
    const promise = this.loadOrCreateProfile(authUser).finally(() => {
      if (this.pendingProfile?.promise === promise) this.pendingProfile = null;
    });
    this.pendingProfile = { userId: authUser.id, promise };
    return promise;
  }

  private async loadOrCreateProfile(authUser: AuthUser): Promise<User> {
    this.email = authUser.email ?? "";
    const existing = await this.client.from("profiles").select("*").eq("id", authUser.id).maybeSingle<ProfileRow>();
    if (existing.error) throw friendly(existing.error);
    if (existing.data) return toUser(existing.data, this.email);

    const displayName = String(authUser.user_metadata?.display_name ?? "").trim() || this.email.split("@")[0];
    const created = await this.client
      .from("profiles")
      .insert({
        id: authUser.id,
        display_name: displayName,
        calorie_goal: DEFAULT_GOALS.calorieGoal,
        protein_goal: DEFAULT_GOALS.proteinGoal,
        carb_goal: DEFAULT_GOALS.carbGoal,
        fat_goal: DEFAULT_GOALS.fatGoal,
      })
      .select("*")
      .single<ProfileRow>();

    if (created.error) {
      // Another tab created it at the same moment; just read it back.
      if (created.error.code === "23505") {
        const again = await this.client.from("profiles").select("*").eq("id", authUser.id).single<ProfileRow>();
        if (again.error) throw friendly(again.error);
        return toUser(again.data, this.email);
      }
      throw friendly(created.error);
    }

    // Brand-new account: give it a few everyday foods to start from.
    await this.saveFoods(authUser.id, buildStarterFoods(authUser.id)).catch(() => undefined);
    return toUser(created.data, this.email);
  }

  async signUp(email: string, password: string, displayName: string): Promise<SignUpResult> {
    const { data, error } = await this.client.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { display_name: displayName.trim() }, emailRedirectTo: window.location.origin },
    });
    if (error) throw friendly(error);
    return data.session ? "signed-in" : "check-email";
  }

  async signIn(email: string, password: string): Promise<User> {
    const { data, error } = await this.client.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw friendly(error);
    return this.ensureProfile(data.user);
  }

  async sendPasswordReset(email: string): Promise<void> {
    const { error } = await this.client.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin });
    if (error) throw friendly(error);
  }

  async updatePassword(newPassword: string): Promise<void> {
    const { error } = await this.client.auth.updateUser({ password: newPassword });
    if (error) throw friendly(error);
  }

  async signOut(): Promise<void> {
    const { error } = await this.client.auth.signOut();
    if (error) await this.client.auth.signOut({ scope: "local" });
  }

  async deleteAccount(): Promise<void> {
    const { error } = await this.client.rpc("delete_my_account");
    if (error) throw friendly(error);
    await this.client.auth.signOut({ scope: "local" });
  }

  openedFromRecoveryLink(): boolean {
    const v = this.recoveryLink;
    this.recoveryLink = false;
    return v;
  }

  onAuthEvent(cb: (event: AuthEvent) => void): () => void {
    const { data } = this.client.auth.onAuthStateChange((event) => {
      // Supabase asks that callbacks not await its own calls, so hand off.
      if (event === "PASSWORD_RECOVERY") setTimeout(() => cb("password-recovery"), 0);
      else if (event === "SIGNED_IN") setTimeout(() => cb("signed-in"), 0);
      else if (event === "SIGNED_OUT") setTimeout(() => cb("signed-out"), 0);
    });
    return () => data.subscription.unsubscribe();
  }

  // ---------- Profile ----------
  async updateUser(userId: ID, patch: UserPatch): Promise<User> {
    const row: Partial<ProfileRow> = {};
    if (patch.displayName !== undefined) row.display_name = patch.displayName;
    if (patch.calorieGoal !== undefined) row.calorie_goal = patch.calorieGoal;
    if (patch.proteinGoal !== undefined) row.protein_goal = patch.proteinGoal;
    if (patch.carbGoal !== undefined) row.carb_goal = patch.carbGoal;
    if (patch.fatGoal !== undefined) row.fat_goal = patch.fatGoal;
    if ("weight" in patch) row.weight = patch.weight ?? null;
    if ("targetWeight" in patch) row.target_weight = patch.targetWeight ?? null;
    const { data, error } = await this.client.from("profiles").update(row).eq("id", userId).select("*").single<ProfileRow>();
    if (error) throw friendly(error);
    return toUser(data, this.email);
  }

  // ---------- Latest macro quiz result ----------
  async getMacroQuizResult(userId: ID): Promise<MacroQuizRecord | null> {
    const { data, error } = await this.client
      .from("macro_quiz_results")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle<MacroQuizRow>();
    if (error) throw friendly(error);
    return data ? toMacroQuizRecord(data) : null;
  }

  async saveMacroQuizResult(userId: ID, record: MacroQuizRecord): Promise<MacroQuizRecord> {
    if (record.userId !== userId) throw new BackendError("That item belongs to another account.");
    const { data, error } = await this.client
      .from("macro_quiz_results")
      .upsert(fromMacroQuizRecord(record), { onConflict: "user_id" })
      .select("*")
      .single<MacroQuizRow>();
    if (error) throw friendly(error);
    return toMacroQuizRecord(data);
  }

  async markMacroQuizApplied(userId: ID, appliedAt: string): Promise<void> {
    const { error } = await this.client
      .from("macro_quiz_results")
      .update({ applied_at: appliedAt })
      .eq("user_id", userId)
      .select("user_id")
      .single();
    if (error) throw friendly(error);
  }

  // ---------- Generic helpers ----------
  private async listAll<R>(table: string, userId: ID, order: string): Promise<R[]> {
    const rows: R[] = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await this.client
        .from(table)
        .select("*")
        .eq("user_id", userId)
        .order(order, { ascending: true })
        .order("id", { ascending: true })
        .range(from, from + PAGE - 1);
      if (error) throw friendly(error);
      rows.push(...((data ?? []) as R[]));
      if (!data || data.length < PAGE) return rows;
    }
  }

  private async upsert<R extends { user_id: string }>(table: string, userId: ID, rows: R[]): Promise<void> {
    if (!rows.length) return;
    if (rows.some((r) => r.user_id !== userId)) throw new BackendError("That item belongs to another account.");
    for (let i = 0; i < rows.length; i += 500) {
      const { error } = await this.client.from(table).upsert(rows.slice(i, i + 500), { onConflict: "id" });
      if (error) throw friendly(error);
    }
  }

  private async remove(table: string, userId: ID, id: ID): Promise<void> {
    const { error } = await this.client.from(table).delete().eq("id", id).eq("user_id", userId);
    if (error) throw friendly(error);
  }

  // ---------- Foods ----------
  async listFoods(userId: ID): Promise<Food[]> {
    return (await this.listAll<FoodRow>("foods", userId, "created_at")).map(toFood);
  }
  async saveFoods(userId: ID, foods: Food[]): Promise<Food[]> {
    await this.upsert("foods", userId, foods.map(fromFood));
    return foods;
  }
  async deleteFood(userId: ID, foodId: ID): Promise<void> {
    await this.remove("foods", userId, foodId);
  }

  // ---------- Meals ----------
  async listMeals(userId: ID): Promise<Meal[]> {
    return (await this.listAll<MealRow>("meals", userId, "created_at")).map(toMeal);
  }
  async saveMeals(userId: ID, meals: Meal[]): Promise<Meal[]> {
    await this.upsert("meals", userId, meals.map(fromMeal));
    return meals;
  }
  async deleteMeal(userId: ID, mealId: ID): Promise<void> {
    await this.remove("meals", userId, mealId);
  }

  // ---------- Diary ----------
  async listEntries(userId: ID): Promise<DiaryEntry[]> {
    return (await this.listAll<EntryRow>("entries", userId, "created_at")).map(toEntry);
  }
  async saveEntries(userId: ID, entries: DiaryEntry[]): Promise<DiaryEntry[]> {
    await this.upsert("entries", userId, entries.map(fromEntry));
    return entries;
  }
  async deleteEntry(userId: ID, entryId: ID): Promise<void> {
    await this.remove("entries", userId, entryId);
  }
  async deleteEntries(userId: ID, entryIds: ID[]): Promise<void> {
    for (let i = 0; i < entryIds.length; i += 200) {
      const { error } = await this.client.from("entries").delete().eq("user_id", userId).in("id", entryIds.slice(i, i + 200));
      if (error) throw friendly(error);
    }
  }
}
