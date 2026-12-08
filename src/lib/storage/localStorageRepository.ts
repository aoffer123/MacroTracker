/**
 * This-device backend: everything lives in the browser's localStorage.
 *
 * Used when no cloud database is configured (local development, or running
 * the app on your own computer). The whole database is one JSON document.
 * Every user-owned read filters by userId and every write verifies ownership.
 */

import { createId, nowISO } from "../id";
import type { Database, DiaryEntry, Food, ID, MacroQuizRecord, Meal, User } from "../types";
import { OwnershipError, type DataRepository, type LocalAuth, type UserPatch } from "./repository";
import { buildSeedDatabase, DB_VERSION, DEFAULT_GOALS } from "./seed";

export const LOCAL_DB_KEY = "plateful:db:v1";
const SESSION_KEY = "plateful:session:v1";

/** In-memory fallback for private browsing or blocked storage. */
const memory = new Map<string, string>();

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return memory.get(key) ?? null;
  }
}

function write(key: string, value: string) {
  memory.set(key, value);
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* storage unavailable; memory copy keeps the session working */
  }
}

type Owned = { id: ID; userId: ID };

export class LocalStorageBackend implements DataRepository, LocalAuth {
  readonly mode = "local" as const;
  private cache: Database | null = null;

  private db(): Database {
    if (this.cache) return this.cache;
    const raw = read(LOCAL_DB_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as Database;
        if (parsed.version === DB_VERSION) {
          // Add the new collection in place; never reseed or wipe existing records.
          const needsMigration = !Array.isArray(parsed.macroQuizResults);
          if (needsMigration) parsed.macroQuizResults = [];
          this.cache = parsed;
          if (needsMigration) this.persist();
          return parsed;
        }
      } catch {
        /* fall through to reseed */
      }
    }
    this.cache = buildSeedDatabase();
    this.persist();
    return this.cache;
  }

  private persist() {
    if (this.cache) write(LOCAL_DB_KEY, JSON.stringify(this.cache));
  }

  private upsertMany<T extends Owned>(list: T[], userId: ID, records: T[]): T[] {
    // Check every record first so a batch is all-or-nothing.
    for (const r of records) {
      if (r.userId !== userId) throw new OwnershipError();
      const existing = list.find((x) => x.id === r.id);
      if (existing && existing.userId !== userId) throw new OwnershipError();
    }
    for (const r of records) {
      const i = list.findIndex((x) => x.id === r.id);
      if (i >= 0) list[i] = r;
      else list.push(r);
    }
    this.persist();
    return records;
  }

  private remove(key: "foods" | "meals" | "entries", userId: ID, id: ID) {
    const db = this.db();
    const list = db[key] as Owned[];
    const found = list.find((r) => r.id === id);
    if (found && found.userId !== userId) throw new OwnershipError();
    (db[key] as Owned[]) = list.filter((r) => r.id !== id);
    this.persist();
  }

  // ---------- Profiles & session ----------
  async listProfiles(): Promise<User[]> {
    return [...this.db().users].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async createProfile(name: string): Promise<User> {
    const clean = name.trim();
    const user: User = { id: createId("user"), username: clean, displayName: clean, createdAt: nowISO(), ...DEFAULT_GOALS };
    this.db().users.push(user);
    this.persist();
    await this.selectProfile(user.id);
    return user;
  }

  async selectProfile(userId: ID): Promise<User> {
    const user = this.db().users.find((u) => u.id === userId);
    if (!user) throw new Error("Profile not found.");
    write(SESSION_KEY, JSON.stringify({ currentUserId: userId }));
    return user;
  }

  async getCurrentUser(): Promise<User | null> {
    const raw = read(SESSION_KEY);
    if (!raw) return null;
    try {
      const id = (JSON.parse(raw) as { currentUserId: ID | null }).currentUserId;
      return this.db().users.find((u) => u.id === id) ?? null;
    } catch {
      return null;
    }
  }

  async signOut(): Promise<void> {
    write(SESSION_KEY, JSON.stringify({ currentUserId: null }));
  }

  async deleteAccount(userId: ID): Promise<void> {
    const db = this.db();
    db.users = db.users.filter((u) => u.id !== userId);
    db.foods = db.foods.filter((r) => r.userId !== userId);
    db.meals = db.meals.filter((r) => r.userId !== userId);
    db.entries = db.entries.filter((r) => r.userId !== userId);
    db.macroQuizResults = db.macroQuizResults.filter((r) => r.userId !== userId);
    this.persist();
    await this.signOut();
  }

  async updateUser(userId: ID, patch: UserPatch): Promise<User> {
    const db = this.db();
    const i = db.users.findIndex((u) => u.id === userId);
    if (i < 0) throw new Error("Profile not found.");
    db.users[i] = { ...db.users[i], ...patch };
    this.persist();
    return db.users[i];
  }

  // ---------- Latest macro quiz result ----------
  async getMacroQuizResult(userId: ID): Promise<MacroQuizRecord | null> {
    if (!this.db().users.some((u) => u.id === userId)) throw new OwnershipError();
    return this.db().macroQuizResults.find((r) => r.userId === userId) ?? null;
  }

  async saveMacroQuizResult(userId: ID, record: MacroQuizRecord): Promise<MacroQuizRecord> {
    if (record.userId !== userId || !this.db().users.some((u) => u.id === userId)) {
      throw new OwnershipError();
    }
    const db = this.db();
    db.macroQuizResults = [
      ...db.macroQuizResults.filter((r) => r.userId !== userId),
      record,
    ];
    this.persist();
    return record;
  }

  async markMacroQuizApplied(userId: ID, appliedAt: string): Promise<void> {
    const db = this.db();
    const record = db.macroQuizResults.find((r) => r.userId === userId);
    if (!record) throw new OwnershipError();
    record.appliedAt = appliedAt;
    this.persist();
  }

  // ---------- Foods ----------
  async listFoods(userId: ID): Promise<Food[]> {
    return this.db().foods.filter((f) => f.userId === userId);
  }
  async saveFoods(userId: ID, foods: Food[]): Promise<Food[]> {
    return this.upsertMany(this.db().foods, userId, foods);
  }
  async deleteFood(userId: ID, foodId: ID): Promise<void> {
    this.remove("foods", userId, foodId);
  }

  // ---------- Meals ----------
  async listMeals(userId: ID): Promise<Meal[]> {
    return this.db().meals.filter((m) => m.userId === userId);
  }
  async saveMeals(userId: ID, meals: Meal[]): Promise<Meal[]> {
    return this.upsertMany(this.db().meals, userId, meals);
  }
  async deleteMeal(userId: ID, mealId: ID): Promise<void> {
    this.remove("meals", userId, mealId);
  }

  // ---------- Diary ----------
  async listEntries(userId: ID): Promise<DiaryEntry[]> {
    return this.db().entries.filter((e) => e.userId === userId);
  }
  async saveEntries(userId: ID, entries: DiaryEntry[]): Promise<DiaryEntry[]> {
    return this.upsertMany(this.db().entries, userId, entries);
  }
  async deleteEntry(userId: ID, entryId: ID): Promise<void> {
    await this.deleteEntries(userId, [entryId]);
  }
  async deleteEntries(userId: ID, entryIds: ID[]): Promise<void> {
    const ids = new Set(entryIds);
    const db = this.db();
    if (db.entries.some((entry) => ids.has(entry.id) && entry.userId !== userId)) throw new OwnershipError();
    db.entries = db.entries.filter((entry) => !(entry.userId === userId && ids.has(entry.id)));
    this.persist();
  }
}
