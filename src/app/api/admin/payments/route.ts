import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireStaffSession, writeAuditLog } from "@/lib/auth/staffSession";

const PaymentSchema = z.object({
  paymentId: z.string().uuid().optional(),
  appointmentId: z.string().uuid(),
  totalAmount: z.coerce.number().min(0).max(500000),
  amountPaid: z.coerce.number().min(0).max(500000),
  refundedAmount: z.coerce.number().min(0).max(500000).default(0),
  paymentMethod: z.enum(["Cash", "UPI", "Card", "Other"]).nullable().optional(),
  paymentStatus: z.enum(["UNPAID", "PARTIAL", "PAID", "REFUNDED"]),
  paymentDate: z.string().optional().nullable(),
  receiptNumber: z.string().trim().max(48).optional().or(z.literal("")),
  referenceNumber: z.string().trim().max(120).optional().or(z.literal("")),
  notes: z.string().trim().max(400).optional().or(z.literal("")),
  isAdjustment: z.boolean().optional().default(false),
  adjustmentReason: z.string().trim().max(300).optional().or(z.literal("")),
});

function generateReceiptNumber(): string {
  const year = new Date().getUTCFullYear();
  return `RCPT-${year}-${crypto.randomInt(10000, 99999)}`;
}

export async function POST(request: NextRequest) {
  const session = await requireStaffSession([
    "owner",
    "administrator",
    "receptionist",
  ]);
  if (!session.ok) {
    return NextResponse.json({ error: session.error }, { status: session.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = PaymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid payment record." },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const { staff, adminDb } = session;

  if (input.isAdjustment && (!input.adjustmentReason || input.adjustmentReason.trim().length < 4)) {
    return NextResponse.json(
      {
        error:
          "Authorised payment adjustments require an audit reason (at least 4 characters).",
      },
      { status: 400 }
    );
  }

  if (
    input.paymentStatus !== "UNPAID" &&
    !input.paymentMethod
  ) {
    return NextResponse.json(
      { error: "Please choose a payment method (Cash, UPI, Card, or Other)." },
      { status: 400 }
    );
  }

  const { data: appt } = await adminDb
    .from("appointments")
    .select("id, patient_id, booking_ref")
    .eq("id", input.appointmentId)
    .maybeSingle();

  if (!appt) {
    return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
  }

  let existingPayment: {
    id: string;
    total_amount: number;
    amount_paid: number;
    payment_status: string;
    receipt_number: string | null;
  } | null = null;

  if (input.paymentId) {
    const { data: ex } = await adminDb
      .from("payment_records")
      .select("id, total_amount, amount_paid, payment_status, receipt_number")
      .eq("id", input.paymentId)
      .maybeSingle();
    existingPayment = ex ?? null;
  }

  const normalizedPayDate = input.paymentDate
    ? input.paymentDate.length === 10
      ? new Date(`${input.paymentDate}T12:00:00+05:30`).toISOString()
      : new Date(input.paymentDate).toISOString()
    : input.paymentStatus !== "UNPAID"
    ? new Date().toISOString()
    : null;

  const receiptNo =
    input.receiptNumber?.trim() ||
    existingPayment?.receipt_number ||
    (input.paymentStatus !== "UNPAID" ? generateReceiptNumber() : null);

  const recordPayload = {
    appointment_id: appt.id,
    patient_id: appt.patient_id,
    payment_model: "PAY_AT_CLINIC",
    total_amount: input.totalAmount,
    amount_paid: input.amountPaid,
    refunded_amount: input.refundedAmount,
    payment_method: input.paymentStatus === "UNPAID" ? null : input.paymentMethod ?? null,
    payment_date: normalizedPayDate,
    receipt_number: receiptNo,
    reference_number: input.referenceNumber || null,
    payment_status: input.paymentStatus,
    adjustment_reason: input.adjustmentReason || null,
    notes: input.notes || null,
    recorded_by: staff.id,
  };

  let saved;
  if (existingPayment) {
    const { data, error } = await adminDb
      .from("payment_records")
      .update(recordPayload)
      .eq("id", existingPayment.id)
      .select("*")
      .single();
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    saved = data;
  } else {
    const { data, error } = await adminDb
      .from("payment_records")
      .insert(recordPayload)
      .select("*")
      .single();
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    saved = data;
  }

  const actionType = input.isAdjustment
    ? "AUTHORISED_ADJUSTMENT"
    : input.paymentStatus === "REFUNDED"
    ? "REFUND_RECORDED"
    : input.paymentStatus === "PARTIAL"
    ? "PARTIAL_PAYMENT"
    : "PAYMENT_RECORDED";

  await adminDb.from("payment_history_logs").insert({
    payment_id: saved.id,
    appointment_id: appt.id,
    action_type: actionType,
    previous_total_amount: existingPayment?.total_amount ?? null,
    new_total_amount: input.totalAmount,
    previous_amount_paid: existingPayment?.amount_paid ?? null,
    new_amount_paid: input.amountPaid,
    previous_status: existingPayment?.payment_status ?? null,
    new_status: input.paymentStatus,
    payment_method: recordPayload.payment_method,
    receipt_number: receiptNo,
    reason:
      input.adjustmentReason ||
      input.notes ||
      `Pay at Clinic ${input.paymentStatus} recorded`,
    recorded_by: staff.id,
  });

  await writeAuditLog({
    adminDb,
    actorStaffId: staff.id,
    actorRole: staff.role,
    action: actionType,
    entityType: "payment_records",
    entityId: saved.id,
    details: {
      bookingRef: appt.booking_ref,
      receiptNumber: receiptNo,
      paymentStatus: input.paymentStatus,
      totalAmount: input.totalAmount,
      amountPaid: input.amountPaid,
      refundedAmount: input.refundedAmount,
      method: recordPayload.payment_method,
      reason: input.adjustmentReason || null,
    },
  });

  return NextResponse.json({ ok: true, payment: saved });
}
