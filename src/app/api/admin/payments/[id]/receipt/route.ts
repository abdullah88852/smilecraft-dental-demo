import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { requireStaffSession, writeAuditLog } from "@/lib/auth/staffSession";
import { buildPaymentReceiptPdfBuffer } from "@/lib/documents/paymentReceipt";

const STATUS_LABELS: Record<string, string> = {
  UNPAID: "Unpaid",
  PARTIAL: "Partially Paid",
  PAID: "Paid",
  REFUNDED: "Refunded",
};

export async function GET(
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
  const isViewInline = request.nextUrl.searchParams.get("view") === "1";

  const [{ data: payRow, error }, { data: clinicRow }] = await Promise.all([
    adminDb
      .from("payment_records")
      .select(
        `
        *,
        appointment:appointments(booking_ref),
        patient:patients(full_name)
      `
      )
      .eq("id", id)
      .maybeSingle(),
    adminDb.from("clinic_configuration").select("*").eq("id", "default").maybeSingle(),
  ]);

  if (error || !payRow) {
    return NextResponse.json({ error: "Payment record not found." }, { status: 404 });
  }

  if (payRow.payment_status === "UNPAID" && Number(payRow.amount_paid) === 0) {
    return NextResponse.json(
      {
        error:
          "Cannot generate a payment receipt for an UNPAID zero-collection record. Record a payment first.",
      },
      { status: 409 }
    );
  }

  let receiptNumber = payRow.receipt_number as string | null;
  if (!receiptNumber) {
    receiptNumber = `RCPT-${new Date().getUTCFullYear()}-${crypto.randomInt(10000, 99999)}`;
    await adminDb
      .from("payment_records")
      .update({ receipt_number: receiptNumber })
      .eq("id", id);
  }

  const appt = Array.isArray(payRow.appointment)
    ? payRow.appointment[0]
    : payRow.appointment;
  const patient = Array.isArray(payRow.patient) ? payRow.patient[0] : payRow.patient;

  const clinicName = clinicRow?.clinic_name || "SmileCraft Dental Studio";
  const clinicLocationLabel = [clinicRow?.address_line1, clinicRow?.city || "Hyderabad"]
    .filter(Boolean)
    .join(" • ");
  const clinicContactLabel = [
    clinicRow?.contact_phone ? `Phone: ${clinicRow.contact_phone}` : "Reception Desk",
    clinicRow?.contact_email || null,
  ]
    .filter(Boolean)
    .join(" | ");

  const pdfBytes = await buildPaymentReceiptPdfBuffer({
    clinicName,
    clinicLocationLabel: clinicLocationLabel || "Hyderabad, India",
    clinicContactLabel,
    receiptNumber,
    bookingRef: appt?.booking_ref || "Clinic Visit",
    patientName: patient?.full_name || "Registered Patient",
    totalAmount: Number(payRow.total_amount || 0),
    amountPaid: Number(payRow.amount_paid || 0),
    refundedAmount: Number(payRow.refunded_amount || 0),
    outstandingBalance: Number(payRow.outstanding_balance ?? 0),
    paymentMethod: payRow.payment_method || "Clinic Desk",
    paymentStatusLabel: STATUS_LABELS[payRow.payment_status] || payRow.payment_status,
    paymentDateIso: payRow.payment_date || payRow.updated_at || payRow.created_at,
    referenceNumber: payRow.reference_number || null,
    recordedByLabel: `${staff.fullName} (${staff.role.toUpperCase()})`,
    adjustmentReason: payRow.adjustment_reason || null,
  });

  await writeAuditLog({
    adminDb,
    actorStaffId: staff.id,
    actorRole: staff.role,
    action: isViewInline ? "PAYMENT_RECEIPT_VIEWED" : "PAYMENT_RECEIPT_DOWNLOADED",
    entityType: "payment_records",
    entityId: id,
    details: { receiptNumber, bookingRef: appt?.booking_ref },
  });

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${isViewInline ? "inline" : "attachment"}; filename="${receiptNumber}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
