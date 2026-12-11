import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { formatIstTimestampLabel } from "@/lib/timezone/ist";

function assertServerOnly() {
  if (typeof window !== "undefined") {
    throw new Error("Payment receipt generator is strictly server-only.");
  }
}

export interface PaymentReceiptPdfInput {
  clinicName: string;
  clinicLocationLabel: string;
  clinicContactLabel: string;
  receiptNumber: string;
  bookingRef: string;
  patientName: string;
  totalAmount: number;
  amountPaid: number;
  refundedAmount: number;
  outstandingBalance: number;
  paymentMethod: string;
  paymentStatusLabel: string;
  paymentDateIso: string;
  referenceNumber: string | null;
  recordedByLabel: string;
  adjustmentReason?: string | null;
}

/**
 * Generates an official A4 Payment Receipt PDF (strictly distinct from an Appointment Confirmation Slip).
 */
export async function buildPaymentReceiptPdfBuffer(
  input: PaymentReceiptPdfInput
): Promise<Uint8Array> {
  assertServerOnly();

  const pdfDoc = await PDFDocument.create();
  // Standard A4 portrait
  const page = pdfDoc.addPage([595.28, 841.89]);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const emeraldDark = rgb(0.024, 0.306, 0.231);
  const slateDark = rgb(0.118, 0.161, 0.231);
  const slateMuted = rgb(0.35, 0.4, 0.47);
  const softBg = rgb(0.95, 0.98, 0.97);
  const borderCol = rgb(0.82, 0.88, 0.86);

  // Header
  page.drawRectangle({ x: 0, y: 736, width: 595.28, height: 105.89, color: emeraldDark });
  page.drawRectangle({ x: 0, y: 731, width: 595.28, height: 5, color: rgb(0.06, 0.72, 0.5) });

  page.drawText(input.clinicName.toUpperCase(), {
    x: 40,
    y: 794,
    size: 16.5,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  page.drawText("OFFICIAL CLINIC PAYMENT RECEIPT (PAY AT CLINIC)", {
    x: 40,
    y: 772,
    size: 9.5,
    font: fontBold,
    color: rgb(0.75, 0.97, 0.88),
  });
  page.drawText(input.clinicLocationLabel, {
    x: 40,
    y: 754,
    size: 8.5,
    font: fontReg,
    color: rgb(0.88, 0.94, 0.91),
  });

  page.drawText(input.receiptNumber, {
    x: 425,
    y: 794,
    size: 10,
    font: fontBold,
    color: rgb(0.75, 0.97, 0.88),
  });
  page.drawText("PAYMENT RECEIPT ONLY", {
    x: 425,
    y: 777,
    size: 8,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  // Summary Banner
  page.drawRectangle({
    x: 40,
    y: 668,
    width: 515.28,
    height: 44,
    color: softBg,
    borderColor: borderCol,
    borderWidth: 1,
  });
  page.drawText(`PAYMENT STATUS: ${input.paymentStatusLabel.toUpperCase()}`, {
    x: 56,
    y: 693,
    size: 10.5,
    font: fontBold,
    color: emeraldDark,
  });
  page.drawText(
    `Receipt No: ${input.receiptNumber}   |   Appointment Ref: ${input.bookingRef}`,
    {
      x: 56,
      y: 677,
      size: 9,
      font: fontBold,
      color: slateDark,
    }
  );

  // Payment Breakdown Card
  page.drawRectangle({
    x: 40,
    y: 332,
    width: 515.28,
    height: 316,
    color: rgb(0.985, 0.99, 0.995),
    borderColor: borderCol,
    borderWidth: 1,
  });

  const formattedPayDate = formatIstTimestampLabel(new Date(input.paymentDateIso));
  const rows: Array<[string, string]> = [
    ["Receipt Number", input.receiptNumber],
    ["Appointment Reference", input.bookingRef],
    ["Patient Name", input.patientName],
    ["Total Consultation / Visit Fee", `INR ${input.totalAmount.toFixed(2)}`],
    ["Amount Received", `INR ${input.amountPaid.toFixed(2)}`],
    ["Refunded Amount", `INR ${input.refundedAmount.toFixed(2)}`],
    ["Outstanding Balance", `INR ${input.outstandingBalance.toFixed(2)}`],
    ["Payment Method", `${input.paymentMethod} (Pay at Clinic)`],
    ["Payment Date (IST)", formattedPayDate],
    ["Transaction / Desk Ref", input.referenceNumber || "Walk-in Reception Receipt"],
    ["Issued By Staff", input.recordedByLabel],
  ];

  let yPos = 618;
  for (const [label, value] of rows) {
    page.drawText(label, {
      x: 56,
      y: yPos,
      size: 9.2,
      font: fontBold,
      color: slateMuted,
    });
    page.drawText(value.slice(0, 64), {
      x: 245,
      y: yPos,
      size: 9.8,
      font: fontBold,
      color: slateDark,
    });
    if (yPos > 360) {
      page.drawLine({
        start: { x: 56, y: yPos - 8 },
        end: { x: 539, y: yPos - 8 },
        thickness: 0.5,
        color: borderCol,
      });
    }
    yPos -= 26.5;
  }

  if (input.adjustmentReason) {
    page.drawText(`Audit Adjustment Note: ${input.adjustmentReason.slice(0, 88)}`, {
      x: 40,
      y: 304,
      size: 8.8,
      font: fontBold,
      color: rgb(0.65, 0.25, 0.1),
    });
  }

  // Distinct Clarification Box (Never confuse with Appointment Confirmation Slip)
  page.drawRectangle({
    x: 40,
    y: 196,
    width: 515.28,
    height: 78,
    color: softBg,
    borderColor: borderCol,
    borderWidth: 1,
  });
  page.drawText("BILLING & DOCUMENT CLARIFICATION", {
    x: 56,
    y: 252,
    size: 9.5,
    font: fontBold,
    color: slateDark,
  });
  page.drawText(
    "1. This document is strictly a Pay-at-Clinic Financial Payment Receipt, NOT an appointment slip or prescription.",
    { x: 56, y: 234, size: 8.5, font: fontReg, color: slateMuted }
  );
  page.drawText(
    "2. Appointment booking confirmation and schedule authenticity are verified separately via your Confirmation Slip QR.",
    { x: 56, y: 219, size: 8.5, font: fontReg, color: slateMuted }
  );
  page.drawText(
    `3. Clinic Desk Contact: ${input.clinicContactLabel}`,
    { x: 56, y: 204, size: 8.5, font: fontBold, color: emeraldDark }
  );

  page.drawText(
    `${input.clinicName} • Official Payment Receipt ${input.receiptNumber} • Timezone: Asia/Kolkata`,
    { x: 40, y: 62, size: 8.2, font: fontReg, color: slateMuted }
  );

  return pdfDoc.save();
}
