import { redirect } from "next/navigation";
import { hasServiceRoleConfig } from "@/lib/supabase/config";
import { requireStaffSession } from "@/lib/auth/staffSession";
import { ClinicAdminDashboard } from "@/components/admin/protected/ClinicAdminDashboard";

export const dynamic = "force-dynamic";

export default async function ProtectedAdminPage() {
  if (!hasServiceRoleConfig()) {
    redirect("/admin/login");
  }

  const session = await requireStaffSession();
  if (!session.ok) {
    if (session.status === 401 || session.status === 503) {
      redirect("/admin/login");
    }
    const params = new URLSearchParams({
      reason: session.status === 500 ? "db_error" : "unauthorized",
      message: session.error,
    });
    redirect(`/admin/login?${params.toString()}`);
  }

  return <ClinicAdminDashboard initialStaff={session.staff} />;
}
