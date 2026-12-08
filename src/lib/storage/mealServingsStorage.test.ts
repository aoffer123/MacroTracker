import { afterEach, describe, expect, it, vi } from "vitest";
import { LocalStorageBackend, LOCAL_DB_KEY } from "./localStorageRepository";
import type { Meal } from "../types";

afterEach(() => vi.unstubAllGlobals());

describe("local meal servings persistence", () => {
  it("saves and reloads serving yields without changing the storage version", async () => {
    const values = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => { values.set(key, value); },
      },
    });
    const backend = new LocalStorageBackend();
    const user = (await backend.listProfiles())[0];
    const meal: Meal = {
      id: "test-batch", userId: user.id, name: "Batch", items: [], servings: 6,
      createdAt: "2026-12-05", updatedAt: "2026-12-05",
    };
    await backend.saveMeals(user.id, [meal]);
    expect((await new LocalStorageBackend().listMeals(user.id)).find((m) => m.id === meal.id)?.servings).toBe(6);
    expect(JSON.parse(values.get(LOCAL_DB_KEY)!).version).toBe(1);
  });
});
