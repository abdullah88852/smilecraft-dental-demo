import { NextResponse } from "next/server";
import { requireStaffSession } from "@/lib/auth/staffSession";

export async function GET() {
  const session = await requireStaffSession();
  if (!session.ok) {
    return NextResponse.json({ error: session.error }, { status: session.status });
  }

  await session.adminDb
    .from("clinic_staff")
    .update({ last_login_at: new Date().toISOString() })
    .eq("id", session.staff.id);

  return NextResponse.json({
    staff: {
      id: session.staff.id,
      email: session.staff.email,
      fullName: session.staff.fullName,
      role: session.staff.role,
      linkedDentistId: session.staff.linkedDentistId,
    },
  });
}
