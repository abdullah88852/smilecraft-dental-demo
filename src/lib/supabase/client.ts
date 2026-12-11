import { createBrowserClient } from "@supabase/ssr";
import {
  getPublicSupabaseAnonKey,
  getPublicSupabaseUrl,
} from "./config";

/**
 * Official `@supabase/supabase-client-nextjs` browser client helper.
 * Uses ONLY the public Supabase Project URL and Publishable/Anon key.
 */
export function createClient() {
  return createBrowserClient(
    getPublicSupabaseUrl(),
    getPublicSupabaseAnonKey()
  );
}
