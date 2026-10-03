import type { DataRepository } from "./repository";
import { LocalStorageRepository } from "./localStorageRepository";

let instance: DataRepository | null = null;

/**
 * The single place that decides which storage backend the app uses.
 * Swap this for an API-backed repository when a real database is added.
 */
export function getRepository(): DataRepository {
  if (!instance) instance = new LocalStorageRepository();
  return instance;
}

export type { DataRepository } from "./repository";
