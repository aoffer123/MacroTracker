import { afterEach, describe, expect, it, vi } from "vitest";
import { calculateMacroPlan, type QuizAnswers } from "../macroCalculator";
import type { Database, MacroQuizRecord } from "../types";
import { LocalStorageBackend, LOCAL_DB_KEY } from "./localStorageRepository";
import { buildSeedDatabase } from "./seed";

const answers: QuizAnswers = {
  sex: "female",
  age: 25,
  heightFt: 5,
  heightIn: 4,
  weightLb: 175,
  activity: "moderate",
  goal: "recomp",
};

function mockStorage() {
  const items = new Map<string, string>();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (k: string) => items.get(k) ?? null,
      setItem: (k: string, v: string) => { items.set(k, v); },
      removeItem: (k: string) => { items.delete(k); },
    },
  });
  return items;
}

afterEach(() => vi.unstubAllGlobals());

describe("local macro quiz persistence", () => {
  it("adds quiz storage without losing existing local profile and diary records", async () => {
    const storage = mockStorage();
    const old = buildSeedDatabase();
    const previous = { ...old } as Partial<Database>;
    delete previous.macroQuizResults;
    storage.set(LOCAL_DB_KEY, JSON.stringify(previous));
    const backend = new LocalStorageBackend();
    expect(await backend.getMacroQuizResult(old.users[0].id)).toBeNull();
    const migrated = JSON.parse(storage.get(LOCAL_DB_KEY)!) as Database;
    expect(migrated.users).toHaveLength(old.users.length);
    expect(migrated.entries).toHaveLength(old.entries.length);
    expect(migrated.macroQuizResults).toEqual([]);
  });

  it("saves, reloads, and deletes a user's quiz result", async () => {
    const storage = mockStorage();
    const initial = buildSeedDatabase();
    storage.set(LOCAL_DB_KEY, JSON.stringify(initial));
    const userId = initial.users[0].id;
    const record: MacroQuizRecord = {
      userId,
      answers,
      result: calculateMacroPlan(answers),
      calculatedAt: "2026-11-05T00:00:00.000Z",
      appliedAt: null,
    };

    const backend = new LocalStorageBackend();
    await backend.saveMacroQuizResult(userId, record);
    await backend.markMacroQuizApplied(userId, "2026-11-05T01:00:00.000Z");
    const restored = await new LocalStorageBackend().getMacroQuizResult(userId);
    expect(restored?.result.calories).toBe(record.result.calories);
    expect(restored?.appliedAt).toBe("2026-11-05T01:00:00.000Z");
    await expect(backend.saveMacroQuizResult(initial.users[1].id, record)).rejects.toThrow();
    await backend.deleteAccount(userId);
    expect(await new LocalStorageBackend().getMacroQuizResult(userId)).rejects.toThrow();
    expect((JSON.parse(storage.get(LOCAL_DB_KEY)!) as Database).macroQuizResults).toEqual([]);
  });
});
