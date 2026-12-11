import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import {
  createClient as createSupabaseJsClient,
  type SupabaseClient,
} from "@supabase/supabase-js";
import {
  getPublicSupabaseAnonKey,
  getPublicSupabaseUrl,
  hasPublicSupabaseConfig,
  hasServiceRoleConfig,
} from "./config";

/**
 * Cookie-backed Supabase SSR client scoped to the signed-in auth user (respects RLS).
 */
export async function createSupabaseServerClient(): Promise<SupabaseClient | null> {
  if (typeof window !== "undefined") {
    throw new Error("createSupabaseServerClient must only be called on the server.");
  }
  if (!hasPublicSupabaseConfig()) {
    return null;
  }

  const cookieStore = await cookies();
  return createServerClient(
    getPublicSupabaseUrl(),
    getPublicSupabaseAnonKey(),
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Cookie mutation inside a pure Server Component render can be safely ignored
            // when middleware refreshes the session cleanly.
          }
        },
      },
    }
  );
}

/** Official `@supabase/supabase-client-nextjs` alias for SSR cookie-backed queries */
export const createClient = createSupabaseServerClient;

/**
 * Elevated server-only Supabase Service Role client for validated API writes,
 * RBAC enforcement, notification queueing, and PDF generation.
 * NEVER import or call from browser code.
 */
export function createSupabaseAdminClient(): SupabaseClient | null {
  if (typeof window !== "undefined") {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY access attempted from browser context.");
  }
  if (!hasServiceRoleConfig()) {
    return null;
  }

  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!.trim();
  return createSupabaseJsClient(getPublicSupabaseUrl(), serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
