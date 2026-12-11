import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireStaffSession, writeAuditLog } from "@/lib/auth/staffSession";

const UpdatePatientSchema = z
  .object({
    age: z.preprocess(
      (v) => (v === "" || v === undefined || v === null ? null : v),
      z.coerce.number().int().min(1, "Age must be between 1 and 115.").max(115).nullable()
    ),
    gender: z.preprocess(
      (v) => (v === "" || v === undefined || v === null ? null : v),
      z.enum(["Male", "Female", "Other", "Prefer not to say"]).nullable()
    ),
    guardianName: z.string().trim().max(120).optional().nullable(),
    guardianVerified: z.boolean().optional().default(false),
  })
  .superRefine((data, ctx) => {
    if (data.age !== null && data.age < 18) {
      if (!data.guardianName || data.guardianName.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["guardianName"],
          message: "Parent or guardian full name is required when age is below 18.",
        });
      }
    }
  });

/**
 * Allows Owner / Administrator / Receptionist to record or update patient age,
 * gender, and minor guardian verification details after initial booking request.
 */
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireStaffSession([
    "owner",
    "administrator",
    "receptionist",
  ]);
  if (!session.ok) {
    return NextResponse.json({ error: session.error }, { status: session.status });
  }

  const { id } = await context.params;
  const { staff, adminDb } = session;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = UpdatePatientSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid patient details." },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const isMinor = input.age !== null && input.age < 18;
  const guardianName = isMinor ? input.guardianName?.trim() || null : null;
  const guardianVerified = isMinor ? Boolean(input.guardianVerified) : false;

  const { data: updatedPatient, error: updErr } = await adminDb
    .from("patients")
    .update({
      age: input.age,
      gender: input.gender,
      guardian_name: guardianName,
      guardian_verified: guardianVerified,
    })
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (updErr) {
    return NextResponse.json({ error: updErr.message }, { status: 500 });
  }
  if (!updatedPatient) {
    return NextResponse.json({ error: "Patient record not found." }, { status: 404 });
  }

  // Keep active appointment verification flags in sync
  await adminDb
    .from("appointments")
    .update({
      requires_reception_verification: isMinor && !guardianVerified,
    })
    .eq("patient_id", id)
    .in("status", ["PENDING", "CLARIFICATION_REQUESTED", "CONFIRMED"]);

  await writeAuditLog({
    adminDb,
    actorStaffId: staff.id,
    actorRole: staff.role,
    action: "PATIENT_DEMOGRAPHICS_UPDATED",
    entityType: "patients",
    entityId: id,
    details: {
      ageRecorded: input.age !== null,
      genderRecorded: input.gender !== null,
      isMinor,
      guardianVerified,
    },
  });

  return NextResponse.json({ ok: true, patient: updatedPatient });
}
