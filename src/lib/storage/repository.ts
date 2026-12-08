/**
 * The persistence contract. UI code only ever talks to these interfaces, so
 * the storage backend (this device, or the Supabase cloud database) can change
 * without touching components.
 *
 * Every user-owned method takes the `userId` explicitly. The cloud backend
 * also enforces ownership in the database itself (row-level security), so a
 * user can never read or change someone else's rows even with a modified app.
 */

import type { DiaryEntry, Food, ID, MacroQuizRecord, Meal, User } from "../types";

export type NewUserInput = Pick<User, "username" | "displayName"> & Partial<Pick<User, "calorieGoal" | "proteinGoal" | "carbGoal" | "fatGoal">>;
export type UserPatch = Partial<Omit<User, "id" | "createdAt" | "username">>;

/** Reading and writing a signed-in user's records. */
export interface DataRepository {
  updateUser(userId: ID, patch: UserPatch): Promise<User>;

  getMacroQuizResult(userId: ID): Promise<MacroQuizRecord | null>;
  saveMacroQuizResult(userId: ID, record: MacroQuizRecord): Promise<MacroQuizRecord>;
  markMacroQuizApplied(userId: ID, appliedAt: string): Promise<void>;

  listFoods(userId: ID): Promise<Food[]>;
  saveFoods(userId: ID, foods: Food[]): Promise<Food[]>;
  deleteFood(userId: ID, foodId: ID): Promise<void>;

  listMeals(userId: ID): Promise<Meal[]>;
  saveMeals(userId: ID, meals: Meal[]): Promise<Meal[]>;
  deleteMeal(userId: ID, mealId: ID): Promise<void>;

  listEntries(userId: ID): Promise<DiaryEntry[]>;
  saveEntries(userId: ID, entries: DiaryEntry[]): Promise<DiaryEntry[]>;
  deleteEntry(userId: ID, entryId: ID): Promise<void>;
  deleteEntries(userId: ID, entryIds: ID[]): Promise<void>;
}

/** Shared by both sign-in styles. */
interface AuthBase {
  getCurrentUser(): Promise<User | null>;
  signOut(): Promise<void>;
  /** Permanently deletes the signed-in user and all their records. */
  deleteAccount(userId: ID): Promise<void>;
}

/** This-device mode: pick or create a profile, no password. */
export interface LocalAuth extends AuthBase {
  mode: "local";
  listProfiles(): Promise<User[]>;
  selectProfile(userId: ID): Promise<User>;
  createProfile(name: string): Promise<User>;
}

export type SignUpResult = "signed-in" | "check-email";
export type AuthEvent = "signed-in" | "signed-out" | "password-recovery";

/** Cloud mode: real email + password accounts. */
export interface CloudAuth extends AuthBase {
  mode: "cloud";
  signUp(email: string, password: string, displayName: string): Promise<SignUpResult>;
  signIn(email: string, password: string): Promise<User>;
  sendPasswordReset(email: string): Promise<void>;
  updatePassword(newPassword: string): Promise<void>;
  onAuthEvent(cb: (event: AuthEvent) => void): () => void;
  /** True when the page was opened from a password-reset email link. */
  openedFromRecoveryLink(): boolean;
}

export type AuthService = LocalAuth | CloudAuth;

export interface Backend {
  auth: AuthService;
  data: DataRepository;
}

export class OwnershipError extends Error {
  constructor() {
    super("That record belongs to a different user.");
  }
}

/** Friendly message for anything a backend throws. */
export class BackendError extends Error {}
