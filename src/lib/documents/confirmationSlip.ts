import crypto from "node:crypto";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";
import { formatIstTimestampLabel, formatTime24To12Ist } from "@/lib/timezone/ist";

function assertServerContext() {
  if (typeof window !== "undefined") {
    throw new Error("Cryptographic verification utilities are server-only.");
  }
}

function getSigningSecret(): string {
  assertServerContext();
  return (
    process.env.APPOINTMENT_QR_SIGNING_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    "smilecraft-local-dev-signing-fallback"
  );
}

function getAesKey(): Buffer {
  return crypto.createHash("sha256").update(getSigningSecret()).digest();
}

export function generateOpaqueVerificationToken(): string {
  assertServerContext();
  return crypto.randomBytes(24).toString("base64url");
}

export function generateVerificationCode(): string {
  assertServerContext();
  return `SCQR-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

export function hashVerificationToken(rawToken: string): string {
  assertServerContext();
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function encryptVerificationToken(rawToken: string): string {
  assertServerContext();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getAesKey(), iv);
  const encrypted = Buffer.concat([cipher.update(rawToken, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptVerificationToken(cipherText: string): string | null {
  assertServerContext();
  const parts = cipherText.split(".");
  if (parts.length !== 3) return null;
  try {
    const iv = Buffer.from(parts[0], "base64url");
    const tag = Buffer.from(parts[1], "base64url");
    const data = Buffer.from(parts[2], "base64url");
    const decipher = crypto.createDecipheriv("aes-256-gcm", getAesKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

export interface SlipBindingPayload {
  appointmentId: string;
  bookingRef: string;
  patientName: string;
  assignedDentistId: string;
  confirmedDate: string;
  confirmedTimeIst: string;
  tokenNumber: number;
  version: number;
}

export function computeSlipPayloadHmac(payload: SlipBindingPayload): string {
  assertServerContext();
  const canonical = [
    payload.appointmentId,
    payload.bookingRef,
    payload.patientName.trim(),
    payload.assignedDentistId,
    payload.confirmedDate,
    payload.confirmedTimeIst.slice(0, 8),
    String(payload.tokenNumber),
    String(payload.version),
  ].join("|");
  return crypto.createHmac("sha256", getSigningSecret()).update(canonical).digest("hex");
}

export interface ConfirmationPdfInput {
  clinicName: string;
  clinicLocationLabel: string;
  clinicContactLabel: string;
  bookingRef: string;
  documentNumber: string;
  version: number;
  patientName: string;
  preferredDentistLabel: string;
  assignedDentistName: string;
  assignedDentistSpecialisation: string;
  confirmedDate: string;
  confirmedTimeIst: string;
  tokenNumber: number;
  estimatedWaitMinutes: number | null;
  verificationCode: string;
  verificationUrl: string;
  generatedAt?: Date;
}

/**
 * Generates an A4 branded Appointment Confirmation Slip PDF (NOT a prescription).
 */
export async function buildConfirmationSlipPdfBuffer(
  input: ConfirmationPdfInput
): Promise<Uint8Array> {
  assertServerContext();

  const pdfDoc = await PDFDocument.create();
  // A4 dimensions in points: 595.28 x 841.89
  const page = pdfDoc.addPage([595.28, 841.89]);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const navy = rgb(0.043, 0.122, 0.227);
  const teal = rgb(0.051, 0.58, 0.533);
  const tealSoft = rgb(0.92, 0.98, 0.97);
  const slateText = rgb(0.28, 0.34, 0.42);
  const borderCol = rgb(0.84, 0.88, 0.92);
  const cardBg = rgb(0.97, 0.98, 0.99);
  const amberBg = rgb(0.996, 0.968, 0.91);
  const amberBorder = rgb(0.93, 0.78, 0.46);

  // Header Banner (Top of A4)
  page.drawRectangle({ x: 0, y: 730, width: 595.28, height: 111.89, color: navy });
  page.drawRectangle({ x: 0, y: 725, width: 595.28, height: 5, color: teal });

  // Clean vector logo mark
  page.drawRectangle({
    x: 40,
    y: 766,
    width: 38,
    height: 38,
    color: teal,
    borderRadius: 8,
  } as Parameters<typeof page.drawRectangle>[0]);
  page.drawText("SC", {
    x: 48,
    y: 779,
    size: 16,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  page.drawText(input.clinicName.toUpperCase(), {
    x: 92,
    y: 790,
    size: 17,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  page.drawText("APPOINTMENT CONFIRMATION SLIP  •  ADMINISTRATIVE VISIT RECORD ONLY", {
    x: 92,
    y: 770,
    size: 8.8,
    font: fontBold,
    color: rgb(0.65, 0.94, 0.9),
  });
  page.drawText(input.clinicLocationLabel, {
    x: 92,
    y: 754,
    size: 8.5,
    font: fontReg,
    color: rgb(0.82, 0.87, 0.93),
  });

  // Top-right Document Metadata Badge
  page.drawText(input.documentNumber, {
    x: 422,
    y: 790,
    size: 9.5,
    font: fontBold,
    color: rgb(0.65, 0.94, 0.9),
  });
  page.drawText(`Revision v${input.version}`, {
    x: 422,
    y: 774,
    size: 8.5,
    font: fontReg,
    color: rgb(1, 1, 1),
  });

  // Verification Status Strip
  page.drawRectangle({
    x: 40,
    y: 662,
    width: 515.28,
    height: 44,
    color: tealSoft,
    borderColor: teal,
    borderWidth: 1,
  });
  page.drawText("STATUS: CONFIRMED BY CLINIC", {
    x: 56,
    y: 687,
    size: 10.5,
    font: fontBold,
    color: navy,
  });
  page.drawText(
    `Booking Reference: ${input.bookingRef}   |   Queue Token: #${input.tokenNumber}`,
    {
      x: 56,
      y: 671,
      size: 9,
      font: fontBold,
      color: teal,
    }
  );

  // Main Details Box (Left Column Values, Right Highlight Token)
  page.drawRectangle({
    x: 40,
    y: 344,
    width: 515.28,
    height: 298,
    color: cardBg,
    borderColor: borderCol,
    borderWidth: 1,
  });

  const rows: Array<[string, string]> = [
    ["Appointment Reference", input.bookingRef],
    ["Patient Full Name", input.patientName],
    ["Assigned Dentist", `${input.assignedDentistName} (${input.assignedDentistSpecialisation})`],
    ["Preferred Request", input.preferredDentistLabel],
    ["Confirmed Date", input.confirmedDate],
    ["Confirmed Time (IST)", `${formatTime24To12Ist(input.confirmedTimeIst)} IST`],
    [
      "Assigned Token Number",
      `Token #${input.tokenNumber}${
        input.estimatedWaitMinutes !== null
          ? ` (Est. queue wait ~${input.estimatedWaitMinutes} mins)`
          : ""
      }`,
    ],
    [
      "Payment Instructions",
      "Please complete your consultation payment at the clinic reception.",
    ],
    ["Clinic Contact", input.clinicContactLabel],
    [
      "Generated Date (IST)",
      formatIstTimestampLabel(input.generatedAt ?? new Date()),
    ],
  ];

  let yPos = 612;
  for (const [label, value] of rows) {
    page.drawText(label, {
      x: 56,
      y: yPos,
      size: 9.2,
      font: fontBold,
      color: slateText,
    });
    page.drawText(value.slice(0, 68), {
      x: 215,
      y: yPos,
      size: 9.8,
      font: fontBold,
      color: navy,
    });
    if (yPos > 372) {
      page.drawLine({
        start: { x: 56, y: yPos - 9 },
        end: { x: 539, y: yPos - 9 },
        thickness: 0.5,
        color: borderCol,
      });
    }
    yPos -= 28;
  }

  // QR Verification Box
  const qrPngBuffer = await QRCode.toBuffer(input.verificationUrl, {
    type: "png",
    width: 240,
    margin: 1,
    color: { dark: "#0b1f3a", light: "#ffffff" },
  });
  const qrImage = await pdfDoc.embedPng(qrPngBuffer);

  page.drawRectangle({
    x: 40,
    y: 162,
    width: 515.28,
    height: 160,
    color: rgb(1, 1, 1),
    borderColor: borderCol,
    borderWidth: 1,
  });
  page.drawImage(qrImage, {
    x: 56,
    y: 180,
    width: 124,
    height: 124,
  });

  page.drawText("LIVE SERVER-SIDE QR VERIFICATION", {
    x: 198,
    y: 288,
    size: 10.5,
    font: fontBold,
    color: navy,
  });
  page.drawText(`Verification Code: ${input.verificationCode}`, {
    x: 198,
    y: 268,
    size: 9.5,
    font: fontBold,
    color: teal,
  });
  page.drawText(
    "Scan this QR code with any smartphone camera to check live appointment validity,",
    { x: 198, y: 246, size: 8.8, font: fontReg, color: slateText }
  );
  page.drawText(
    "cancellation state, or updated reschedule details directly from the clinic database.",
    { x: 198, y: 233, size: 8.8, font: fontReg, color: slateText }
  );
  page.drawText(
    "Authenticity is established by the live database record linked to this opaque token,",
    { x: 198, y: 210, size: 8.5, font: fontReg, color: slateText }
  );
  page.drawText(
    "not by static PDF text. Altered PDF contents will not match live clinic verification.",
    { x: 198, y: 197, size: 8.5, font: fontBold, color: navy }
  );

  // Explicit Non-Prescription Notice Banner
  page.drawRectangle({
    x: 40,
    y: 94,
    width: 515.28,
    height: 48,
    color: amberBg,
    borderColor: amberBorder,
    borderWidth: 1,
  });
  page.drawText("IMPORTANT: APPOINTMENT CONFIRMATION ONLY — NOT A MEDICAL PRESCRIPTION", {
    x: 54,
    y: 123,
    size: 8.8,
    font: fontBold,
    color: navy,
  });
  page.drawText(
    "This slip confirms reception-assigned scheduling only and contains no diagnosis, clinical chart, or medication advice.",
    {
      x: 54,
      y: 108,
      size: 8.3,
      font: fontReg,
      color: slateText,
    }
  );

  // Footer
  page.drawText(
    `${input.clinicName} • Timezone: Asia/Kolkata (IST) • Document ${input.documentNumber}`,
    {
      x: 40,
      y: 52,
      size: 8.2,
      font: fontReg,
      color: slateText,
    }
  );

  return pdfDoc.save();
}
