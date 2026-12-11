import { getMissingSupabaseEnvVars, hasServiceRoleConfig } from "@/lib/supabase/config";
import { AdminLoginClient } from "@/components/admin/protected/AdminLoginClient";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string; message?: string }>;
}) {
  const configured = hasServiceRoleConfig();
  const missingEnv = getMissingSupabaseEnvVars();
  const query = await searchParams;
  const initialError =
    query.reason && query.message ? query.message : undefined;

  return (
    <AdminLoginClient
      configured={configured}
      missingEnv={missingEnv}
      initialError={initialError}
    />
  );
}
