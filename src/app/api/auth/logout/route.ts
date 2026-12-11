import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireStaffSession, writeAuditLog } from "@/lib/auth/staffSession";

export async function POST() {
  const session = await requireStaffSession();
  if (session.ok) {
    await writeAuditLog({
      adminDb: session.adminDb,
      actorStaffId: session.staff.id,
      actorRole: session.staff.role,
      action: "STAFF_LOGOUT",
      entityType: "clinic_staff",
      entityId: session.staff.id,
    });
  }

  const supabase = await createSupabaseServerClient();
  if (supabase) {
    await supabase.auth.signOut();
  }

  return NextResponse.json({ ok: true });
}
