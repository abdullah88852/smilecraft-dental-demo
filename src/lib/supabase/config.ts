/**
 * Safe Supabase configuration helpers.
 * Supports both modern Supabase Publishable Keys (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`)
 * and legacy Anon Keys (`NEXT_PUBLIC_SUPABASE_ANON_KEY`).
 * Never logs or throws secret values when env vars are missing on fresh clones.
 */

export function getPublicSupabaseUrl(): string {
  return process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
}

export function getPublicSupabaseAnonKey(): string {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    ""
  );
}

export const getPublicSupabasePublishableKey = getPublicSupabaseAnonKey;

export function hasPublicSupabaseConfig(): boolean {
  const url = getPublicSupabaseUrl();
  const publicKey = getPublicSupabaseAnonKey();
  return url.startsWith("https://") && publicKey.length > 20;
}

export function hasServiceRoleConfig(): boolean {
  if (typeof window !== "undefined") return false;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
  return hasPublicSupabaseConfig() && serviceKey.length > 20;
}

export function getMissingSupabaseEnvVars(): string[] {
  const missing: string[] = [];
  if (!getPublicSupabaseUrl().startsWith("https://")) {
    missing.push("NEXT_PUBLIC_SUPABASE_URL");
  }
  if (getPublicSupabaseAnonKey().length <= 20) {
    missing.push("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  }
  if (
    typeof window === "undefined" &&
    (process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "").length <= 20
  ) {
    missing.push("SUPABASE_SERVICE_ROLE_KEY");
  }
  return missing;
}
