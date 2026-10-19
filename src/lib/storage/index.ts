import type { Backend } from "./repository";
import { LocalStorageBackend } from "./localStorageRepository";
import { SupabaseBackend } from "./supabaseBackend";

// Next.js inlines NEXT_PUBLIC_* values at build time, so they must be read literally.
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** True when the app was built with Supabase keys (cloud accounts + sync). */
export const isCloudEnabled = Boolean(SUPABASE_URL && SUPABASE_KEY);

let instance: Backend | null = null;

/**
 * The single place that decides where data lives:
 * Supabase when keys are configured, otherwise this device's browser storage.
 */
export function getBackend(): Backend {
  if (!instance) {
    const backend = isCloudEnabled ? new SupabaseBackend(SUPABASE_URL!, SUPABASE_KEY!) : new LocalStorageBackend();
    instance = { auth: backend, data: backend };
  }
  return instance;
}

export type { Backend, DataRepository, AuthService } from "./repository";
