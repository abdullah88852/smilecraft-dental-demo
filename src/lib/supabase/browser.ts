"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getPublicSupabaseAnonKey,
  getPublicSupabaseUrl,
  hasPublicSupabaseConfig,
} from "./config";

let cachedClient: SupabaseClient | null = null;

/**
 * Browser-safe Supabase client using ONLY the Project URL and Publishable/Anon key.
 * Rejects any accidental secret key (`sb_secret_`) in client runtime.
 */
export function createSupabaseBrowserClient(): SupabaseClient | null {
  if (!hasPublicSupabaseConfig()) {
    return null;
  }

  const url = getPublicSupabaseUrl();
  const publicKey = getPublicSupabaseAnonKey();

  if (publicKey.startsWith("sb_secret_")) {
    console.error(
      "[Supabase] Refusing to initialize browser client with a secret key."
    );
    return null;
  }

  if (!cachedClient) {
    cachedClient = createBrowserClient(url, publicKey);
  }
  return cachedClient;
}
