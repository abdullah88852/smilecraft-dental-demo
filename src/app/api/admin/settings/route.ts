import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireStaffSession, writeAuditLog } from "@/lib/auth/staffSession";

const OpeningHourItemSchema = z.object({
  day: z.string().trim().min(1).max(60),
  time: z.string().trim().min(1).max(80),
  closed: z.boolean().optional().default(false),
});

const SettingsSchema = z.object({
  clinicName: z.string().trim().min(2).max(140),
  tagline: z.string().trim().max(240).optional(),
  contactPhone: z.string().trim().max(32).nullable().optional(),
  whatsappNumber: z.string().trim().max(32).nullable().optional(),
  contactEmail: z.string().trim().email().nullable().optional().or(z.literal("")),
  addressLine1: z.string().trim().max(200).nullable().optional(),
  addressLine2: z.string().trim().max(200).nullable().optional(),
  openingHours: z.array(OpeningHourItemSchema).max(14).optional(),
  defaultSlotMinutes: z.coerce.number().int().min(10).max(120).default(30),
  reminderLeadMinutes: z.literal(60).default(60),
  followUpEnabled: z.boolean().default(true),
  configuredConsultationFee: z.coerce.number().min(0).max(500000).nullable().optional(),
});

export async function PATCH(request: NextRequest) {
  const session = await requireStaffSession(["owner", "administrator"]);
  if (!session.ok) {
    return NextResponse.json({ error: session.error }, { status: session.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = SettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid settings payload." },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const { staff, adminDb } = session;

  const { data, error } = await adminDb
    .from("clinic_configuration")
    .upsert(
      {
        id: "default",
        clinic_name: input.clinicName,
        tagline: input.tagline || "",
        contact_phone: input.contactPhone || null,
        whatsapp_number: input.whatsappNumber || null,
        contact_email: input.contactEmail || null,
        address_line1: input.addressLine1 || null,
        address_line2: input.addressLine2 || null,
        ...(input.openingHours !== undefined ? { opening_hours: input.openingHours } : {}),
        default_slot_minutes: input.defaultSlotMinutes,
        reminder_lead_minutes: input.reminderLeadMinutes,
        follow_up_enabled: input.followUpEnabled,
        configured_consultation_fee:
          input.configuredConsultationFee !== undefined
            ? input.configuredConsultationFee
            : null,
        updated_by: staff.id,
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await writeAuditLog({
    adminDb,
    actorStaffId: staff.id,
    actorRole: staff.role,
    action: "CLINIC_SETTINGS_UPDATED",
    entityType: "clinic_configuration",
    entityId: "default",
  });

  return NextResponse.json({ ok: true, clinicConfig: data });
}
