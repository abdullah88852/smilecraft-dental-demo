import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
} from "@/lib/supabase/server";
import { hasServiceRoleConfig } from "@/lib/supabase/config";

export type StaffRole = "owner" | "administrator" | "receptionist" | "dentist";

const VALID_STAFF_ROLES: readonly StaffRole[] = [
  "owner",
  "administrator",
  "receptionist",
  "dentist",
];

export interface AuthenticatedStaff {
  id: string;
  authUserId: string;
  email: string;
  fullName: string;
  role: StaffRole;
  linkedDentistId: string | null;
  isActive: boolean;
}

export type StaffSessionResult =
  | {
      ok: true;
      staff: AuthenticatedStaff;
      adminDb: NonNullable<ReturnType<typeof createSupabaseAdminClient>>;
    }
  | {
      ok: false;
      status: 401 | 403 | 500 | 503;
      error: string;
    };

/**
 * Verifies the active Supabase Auth user via server cookie session AND confirms
 * an active record in `public.clinic_staff` matching `auth_user_id === user.id`
 * and allowed RBAC roles.
 */
export async function requireStaffSession(
  allowedRoles?: StaffRole[]
): Promise<StaffSessionResult> {
  if (!hasServiceRoleConfig()) {
    return {
      ok: false,
      status: 503,
      error:
        "Supabase backend credentials are not configured yet. Configure .env.local to enable staff authentication.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const adminDb = createSupabaseAdminClient();
  if (!supabase || !adminDb) {
    return {
      ok: false,
      status: 503,
      error: "Supabase server client unavailable.",
    };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      status: 401,
      error: "Authentication required. Please sign in at /admin/login.",
    };
  }

  // Primary lookup via server-only service_role client (bypasses RLS)
  let { data: staffRow, error: staffError } = await adminDb
    .from("clinic_staff")
    .select("id, auth_user_id, email, full_name, role, linked_dentist_id, is_active")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  // If service_role lookup hits a transient/table-grant error, try the signed-in user's
  // own RLS-scoped session lookup (`staff_read_own_or_admin`: auth_user_id = auth.uid())
  if (staffError) {
    console.error("[staffSession] adminDb clinic_staff lookup failed:", {
      code: staffError.code,
      message: staffError.message,
    });

    const fallbackRes = await supabase
      .from("clinic_staff")
      .select("id, auth_user_id, email, full_name, role, linked_dentist_id, is_active")
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (!fallbackRes.error) {
      staffRow = fallbackRes.data;
      staffError = null;
    }
  }

  if (staffError) {
    const isPermissionError =
      staffError.code === "42501" ||
      /permission denied/i.test(staffError.message || "");
    return {
      ok: false,
      status: 500,
      error: isPermissionError
        ? "Database permission error (42501) on public.clinic_staff. Run supabase/migrations/202612110007_schema_role_grants.sql in Supabase SQL Editor and retry."
        : `Unable to verify staff record against database (${staffError.code || "DB_ERROR"}).`,
    };
  }

  if (!staffRow || staffRow.auth_user_id !== user.id) {
    return {
      ok: false,
      status: 403,
      error:
        "Your signed-in account is not authorized as active SmileCraft clinic staff.",
    };
  }

  if (!staffRow.is_active) {
    return {
      ok: false,
      status: 403,
      error:
        "Your clinic staff account is currently deactivated. Contact the clinic owner.",
    };
  }

  const normalizedRole = String(staffRow.role ?? "")
    .trim()
    .toLowerCase() as StaffRole;
  if (!VALID_STAFF_ROLES.includes(normalizedRole)) {
    return {
      ok: false,
      status: 403,
      error: `Invalid staff role assigned ("${staffRow.role}").`,
    };
  }

  if (allowedRoles && !allowedRoles.includes(normalizedRole)) {
    return {
      ok: false,
      status: 403,
      error: `Access denied for role "${normalizedRole}". Required role: ${allowedRoles.join(", ")}.`,
    };
  }

  return {
    ok: true,
    adminDb,
    staff: {
      id: staffRow.id,
      authUserId: staffRow.auth_user_id,
      email: staffRow.email,
      fullName: staffRow.full_name,
      role: normalizedRole,
      linkedDentistId: staffRow.linked_dentist_id ?? null,
      isActive: staffRow.is_active,
    },
  };
}

export async function writeAuditLog(params: {
  adminDb: NonNullable<ReturnType<typeof createSupabaseAdminClient>>;
  actorStaffId: string | null;
  actorRole: string | null;
  action: string;
  entityType: string;
  entityId: string;
  details?: Record<string, unknown>;
}) {
  await params.adminDb.from("admin_audit_logs").insert({
    actor_staff_id: params.actorStaffId,
    actor_role: params.actorRole,
    action: params.action,
    entity_type: params.entityType,
    entity_id: params.entityId,
    details: params.details ?? {},
  });
}
