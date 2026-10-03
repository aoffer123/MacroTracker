/**
 * localStorage implementation of DataRepository.
 *
 * The whole database is one JSON document under a versioned key. Every
 * user-owned read filters by userId and every write verifies ownership, so one
 * profile can never read or change another profile's records.
 */

import { createId, nowISO } from "../id";
import type { Database, DiaryEntry, Food, ID, Meal, User } from "../types";
import { OwnershipError, type DataRepository, type NewUserInput, type UserPatch } from "./repository";
import { buildSeedDatabase, DB_VERSION } from "./seed";

const DB_KEY = "plateful:db:v1";
const SESSION_KEY = "plateful:session:v1";

const DEFAULT_GOALS = { calorieGoal: 2000, proteinGoal: 150, carbGoal: 200, fatGoal: 65 };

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

export class LocalStorageRepository implements DataRepository {
  private cache: Database | null = null;

  private db(): Database {
    if (this.cache) return this.cache;
    const raw = read(DB_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as Database;
        if (parsed.version === DB_VERSION) {
          this.cache = parsed;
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
    if (this.cache) write(DB_KEY, JSON.stringify(this.cache));
  }

  private assertOwner(record: { userId: ID } | undefined, userId: ID) {
    if (record && record.userId !== userId) throw new OwnershipError();
  }

  private upsert<T extends { id: ID; userId: ID }>(list: T[], userId: ID, record: T): T {
    if (record.userId !== userId) throw new OwnershipError();
    const i = list.findIndex((r) => r.id === record.id);
    this.assertOwner(list[i], userId);
    if (i >= 0) list[i] = record;
    else list.push(record);
    this.persist();
    return record;
  }

  private remove<K extends "foods" | "meals" | "entries">(key: K, userId: ID, id: ID) {
    const db = this.db();
    const list = db[key] as Array<{ id: ID; userId: ID }>;
    this.assertOwner(list.find((r) => r.id === id), userId);
    (db[key] as Array<{ id: ID; userId: ID }>) = list.filter((r) => r.id !== id);
    this.persist();
  }

  // Users & session
  async listUsers(): Promise<User[]> {
    return [...this.db().users].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async createUser(input: NewUserInput): Promise<User> {
    const user: User = {
      id: createId("user"),
      username: input.username.trim(),
      displayName: input.displayName.trim() || input.username.trim(),
      createdAt: nowISO(),
      ...DEFAULT_GOALS,
      ...stripUndefined({
        calorieGoal: input.calorieGoal,
        proteinGoal: input.proteinGoal,
        carbGoal: input.carbGoal,
        fatGoal: input.fatGoal,
      }),
    };
    this.db().users.push(user);
    this.persist();
    return user;
  }

  async updateUser(userId: ID, patch: UserPatch): Promise<User> {
    const db = this.db();
    const i = db.users.findIndex((u) => u.id === userId);
    if (i < 0) throw new Error("Profile not found.");
    db.users[i] = { ...db.users[i], ...patch };
    this.persist();
    return db.users[i];
  }

  async deleteUser(userId: ID): Promise<void> {
    const db = this.db();
    db.users = db.users.filter((u) => u.id !== userId);
    db.foods = db.foods.filter((r) => r.userId !== userId);
    db.meals = db.meals.filter((r) => r.userId !== userId);
    db.entries = db.entries.filter((r) => r.userId !== userId);
    this.persist();
  }

  async getCurrentUserId(): Promise<ID | null> {
    const raw = read(SESSION_KEY);
    if (!raw) return null;
    try {
      const id = (JSON.parse(raw) as { currentUserId: ID | null }).currentUserId;
      return this.db().users.some((u) => u.id === id) ? id : null;
    } catch {
      return null;
    }
  }

  async setCurrentUserId(userId: ID | null): Promise<void> {
    write(SESSION_KEY, JSON.stringify({ currentUserId: userId }));
  }

  // Foods
  async listFoods(userId: ID): Promise<Food[]> {
    return this.db().foods.filter((f) => f.userId === userId);
  }
  async saveFood(userId: ID, food: Food): Promise<Food> {
    return this.upsert(this.db().foods, userId, food);
  }
  async deleteFood(userId: ID, foodId: ID): Promise<void> {
    this.remove("foods", userId, foodId);
  }

  // Meals
  async listMeals(userId: ID): Promise<Meal[]> {
    return this.db().meals.filter((m) => m.userId === userId);
  }
  async saveMeal(userId: ID, meal: Meal): Promise<Meal> {
    return this.upsert(this.db().meals, userId, meal);
  }
  async deleteMeal(userId: ID, mealId: ID): Promise<void> {
    this.remove("meals", userId, mealId);
  }

  // Diary
  async listEntries(userId: ID): Promise<DiaryEntry[]> {
    return this.db().entries.filter((e) => e.userId === userId);
  }
  async saveEntries(userId: ID, entries: DiaryEntry[]): Promise<DiaryEntry[]> {
    const list = this.db().entries;
    for (const e of entries) this.upsert(list, userId, e);
    return entries;
  }
  async deleteEntry(userId: ID, entryId: ID): Promise<void> {
    this.remove("entries", userId, entryId);
  }
}

function stripUndefined<T extends object>(obj: T): Partial<T> {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as Partial<T>;
}
