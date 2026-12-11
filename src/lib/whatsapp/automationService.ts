import type { SupabaseClient } from "@supabase/supabase-js";
import { buildConfirmationSlipPdfBuffer } from "@/lib/documents/confirmationSlip";
import {
  formatTime24To12Ist,
  subtractMinutesFromIstDateTime,
} from "@/lib/timezone/ist";
import {
  getWhatsAppServerConfig,
  isWhatsAppCloudConfigured,
  sendWhatsAppTemplateMessage,
  uploadWhatsAppPdfMedia,
} from "./cloudApi";

export function maskPhoneNumber(phone: string): string {
  if (!phone || phone.length <= 6) return "******";
  return `${phone.slice(0, 6)}XXXX${phone.slice(-2)}`;
}

export interface DispatchConfirmationParams {
  adminDb: SupabaseClient;
  originUrl: string;
  appointmentId: string;
  bookingRef: string;
  actionType: "approve" | "reschedule";
  patientId: string;
  patientName: string;
  patientPhoneE164: string;
  dentistName: string;
  dentistSpecialisation: string;
  preferredDentistLabel: string;
  confirmedDate: string;
  confirmedTimeIst: string;
  tokenNumber: number;
  estimatedWaitMinutes: number | null;
  documentId: string;
  documentNumber: string;
  documentVersion: number;
  verificationCode: string;
  rawToken: string;
  hasUpdatesConsent: boolean;
}

/**
 * Handles official WhatsApp Business confirmation dispatch (with A4 PDF attached)
 * AND schedules strictly ONE automatic 60-minute pre-appointment IST reminder.
 * When Meta Cloud API credentials are missing, keeps messaging DISABLED and stores honest previews.
 */
export async function orchestrateConfirmedAppointmentWhatsApp(
  params: DispatchConfirmationParams
) {
  const {
    adminDb,
    originUrl,
    appointmentId,
    bookingRef,
    actionType,
    patientId,
    patientName,
    patientPhoneE164,
    dentistName,
    dentistSpecialisation,
    preferredDentistLabel,
    confirmedDate,
    confirmedTimeIst,
    tokenNumber,
    estimatedWaitMinutes,
    documentId,
    documentNumber,
    documentVersion,
    verificationCode,
    rawToken,
    hasUpdatesConsent,
  } = params;

  const maskedPhone = maskPhoneNumber(patientPhoneE164);
  const friendlyTime = formatTime24To12Ist(confirmedTimeIst);
  const waCfg = getWhatsAppServerConfig();
  const cloudConnected = isWhatsAppCloudConfigured();

  // Fetch clinic contact configuration
  const { data: clinicRow } = await adminDb
    .from("clinic_configuration")
    .select("*")
    .eq("id", "default")
    .maybeSingle();

  const clinicName = clinicRow?.clinic_name || "SmileCraft Dental Studio";
  const clinicContact = [
    clinicRow?.address_line1,
    clinicRow?.city || "Hyderabad",
    clinicRow?.contact_phone ? `Tel: ${clinicRow.contact_phone}` : null,
  ]
    .filter(Boolean)
    .join(" • ");

  const messagePreview = [
    `Hello ${patientName},`,
    `Your dental visit at ${clinicName} is confirmed.`,
    `Ref: ${bookingRef}`,
    `Dentist: ${dentistName}`,
    `Date: ${confirmedDate}`,
    `Time: ${friendlyTime} IST`,
    `Token: #${tokenNumber}`,
    `Clinic: ${clinicContact || "SmileCraft Dental Studio, Hyderabad"}`,
    `Payment: Payment at Clinic – No online payment required.`,
    `Attached: ${documentNumber}.pdf (Confirmation Slip Only — Not a prescription)`,
  ].join("\n");

  const jobType =
    actionType === "approve" ? "APPOINTMENT_CONFIRMATION" : "RESCHEDULE_NOTICE";
  const confirmDedupeKey = `${jobType}:${appointmentId}:${documentVersion}`;

  // Cancel any prior active 60-min reminder before issuing updated one
  await adminDb
    .from("notification_jobs")
    .update({ status: "CANCELLED" })
    .eq("appointment_id", appointmentId)
    .eq("job_type", "REMINDER_60_MIN")
    .in("status", ["QUEUED", "DUE", "FAILED"]);

  if (!hasUpdatesConsent) {
    const { data: skippedJob } = await adminDb
      .from("notification_jobs")
      .upsert(
        {
          appointment_id: appointmentId,
          patient_id: patientId,
          job_type: jobType,
          dedupe_key: confirmDedupeKey,
          scheduled_for: new Date().toISOString(),
          status: "SKIPPED_NO_CONSENT",
          template_name:
            actionType === "approve"
              ? waCfg.templates.confirmation
              : waCfg.templates.reschedule,
          document_id: documentId,
          pdf_attached: false,
          consent_verified: false,
          payload_preview: messagePreview,
          last_error:
            "Patient did not opt into WhatsApp updates; on-screen PDF download retained.",
        },
        { onConflict: "dedupe_key" }
      )
      .select("id")
      .maybeSingle();

    await adminDb.from("notification_delivery_logs").insert({
      notification_job_id: skippedJob?.id ?? null,
      appointment_id: appointmentId,
      recipient_masked: maskedPhone,
      delivery_status: "CANCELLED",
      raw_status: "SKIPPED_NO_CONSENT",
      pdf_attached: false,
      payload_summary:
        "Skipped WhatsApp confirmation (no consent). Secure on-screen A4 PDF download available.",
    });

    return {
      cloudConnected,
      confirmationStatus: "SKIPPED_NO_CONSENT",
      reminderScheduled: false,
    };
  }

  // Build A4 Confirmation Slip PDF bytes for official attachment
  const verificationUrl = `${originUrl.replace(/\/$/, "")}/verify-appointment/${rawToken}`;
  const pdfBytes = await buildConfirmationSlipPdfBuffer({
    clinicName,
    clinicLocationLabel: clinicContact || "Hyderabad, India",
    clinicContactLabel: clinicRow?.contact_phone
      ? `Phone: ${clinicRow.contact_phone}`
      : "Phone: Reception Desk",
    bookingRef,
    documentNumber,
    version: documentVersion,
    patientName,
    preferredDentistLabel,
    assignedDentistName: dentistName,
    assignedDentistSpecialisation: dentistSpecialisation,
    confirmedDate,
    confirmedTimeIst,
    tokenNumber,
    estimatedWaitMinutes,
    verificationCode,
    verificationUrl,
  });

  const templateName =
    actionType === "approve"
      ? waCfg.templates.confirmation
      : waCfg.templates.reschedule;

  // Schedule ONLY ONE 60-minute reminder (Asia/Kolkata confirmed slot minus 60 mins)
  const reminderTimeUtc = subtractMinutesFromIstDateTime(
    confirmedDate,
    confirmedTimeIst,
    60
  );
  const reminderDedupeKey = `REMINDER_60_MIN:${appointmentId}:${confirmedDate}:${confirmedTimeIst}:${documentVersion}`;
  const reminderPreview = `Reminder (60 min before): Hello ${patientName}, your SmileCraft appointment (${bookingRef}) with ${dentistName} starts at ${friendlyTime} IST today (${confirmedDate}). Token #${tokenNumber}. Payment at clinic.`;

  await adminDb.from("notification_jobs").upsert(
    {
      appointment_id: appointmentId,
      patient_id: patientId,
      job_type: "REMINDER_60_MIN",
      dedupe_key: reminderDedupeKey,
      scheduled_for: reminderTimeUtc.toISOString(),
      status: "QUEUED",
      template_name: waCfg.templates.reminder,
      consent_verified: true,
      pdf_attached: false,
      payload_preview: reminderPreview,
    },
    { onConflict: "dedupe_key" }
  );

  // If Meta credentials are missing, keep WhatsApp Cloud API DISABLED and log honest preview
  if (!cloudConnected) {
    const { data: previewJob } = await adminDb
      .from("notification_jobs")
      .upsert(
        {
          appointment_id: appointmentId,
          patient_id: patientId,
          job_type: jobType,
          dedupe_key: confirmDedupeKey,
          scheduled_for: new Date().toISOString(),
          status: "SIMULATED",
          template_name: templateName,
          document_id: documentId,
          pdf_attached: true,
          consent_verified: true,
          payload_preview: messagePreview,
          last_error: "Meta WhatsApp Cloud API not connected (preview only).",
        },
        { onConflict: "dedupe_key" }
      )
      .select("id")
      .maybeSingle();

    await adminDb.from("notification_delivery_logs").insert({
      notification_job_id: previewJob?.id ?? null,
      appointment_id: appointmentId,
      recipient_masked: maskedPhone,
      delivery_status: "SIMULATED_LOGGED",
      raw_status: "NOT_CONNECTED_PREVIEW",
      pdf_attached: true,
      payload_summary: `[Not Connected — Preview Only] Template ${templateName} with ${documentNumber}.pdf & 60-min reminder scheduled for ${reminderTimeUtc.toISOString()}.`,
    });

    return {
      cloudConnected: false,
      confirmationStatus: "SIMULATED",
      reminderScheduled: true,
      reminderScheduledForIso: reminderTimeUtc.toISOString(),
    };
  }

  // LIVE CLOUD API FLOW: Upload PDF via Media API then send official template
  const mediaRes = await uploadWhatsAppPdfMedia({
    pdfBytes,
    filename: `${documentNumber}.pdf`,
  });

  if (!mediaRes.ok) {
    const { data: failJob } = await adminDb
      .from("notification_jobs")
      .upsert(
        {
          appointment_id: appointmentId,
          patient_id: patientId,
          job_type: jobType,
          dedupe_key: confirmDedupeKey,
          scheduled_for: new Date().toISOString(),
          status: "FAILED",
          template_name: templateName,
          document_id: documentId,
          pdf_attached: false,
          consent_verified: true,
          payload_preview: messagePreview,
          retry_count: 1,
          next_retry_at: new Date(Date.now() + 5 * 60_000).toISOString(),
          last_error: `PDF upload failed: ${mediaRes.error}`,
        },
        { onConflict: "dedupe_key" }
      )
      .select("id")
      .maybeSingle();

    await adminDb.from("notification_delivery_logs").insert({
      notification_job_id: failJob?.id ?? null,
      appointment_id: appointmentId,
      recipient_masked: maskedPhone,
      delivery_status: "FAILED",
      raw_status: "MEDIA_UPLOAD_FAILED",
      pdf_attached: false,
      error_detail: mediaRes.error,
      payload_summary: `Failed uploading ${documentNumber}.pdf to Meta Media API.`,
    });

    return {
      cloudConnected: true,
      confirmationStatus: "FAILED",
      reminderScheduled: true,
      error: mediaRes.error,
    };
  }

  const sendRes = await sendWhatsAppTemplateMessage({
    toE164: patientPhoneE164,
    templateName,
    bodyParameters: [
      patientName,
      bookingRef,
      dentistName,
      confirmedDate,
      `${friendlyTime} IST`,
      `Token #${tokenNumber}`,
      clinicContact || clinicName,
      "Payment at Clinic",
    ],
    documentAttachment: {
      mediaId: mediaRes.mediaId,
      filename: `${documentNumber}.pdf`,
    },
  });

  const sentStatus = sendRes.ok ? "SENT" : "FAILED";
  const { data: jobRow } = await adminDb
    .from("notification_jobs")
    .upsert(
      {
        appointment_id: appointmentId,
        patient_id: patientId,
        job_type: jobType,
        dedupe_key: confirmDedupeKey,
        scheduled_for: new Date().toISOString(),
        status: sentStatus,
        template_name: templateName,
        media_id: mediaRes.mediaId,
        document_id: documentId,
        pdf_attached: true,
        consent_verified: true,
        provider_message_id: sendRes.ok ? sendRes.messageId : null,
        retry_count: sendRes.ok ? 0 : 1,
        next_retry_at: sendRes.ok ? null : new Date(Date.now() + 5 * 60_000).toISOString(),
        last_error: sendRes.ok ? null : sendRes.error,
        payload_preview: messagePreview,
      },
      { onConflict: "dedupe_key" }
    )
    .select("id")
    .maybeSingle();

  await adminDb.from("notification_delivery_logs").insert({
    notification_job_id: jobRow?.id ?? null,
    appointment_id: appointmentId,
    recipient_masked: maskedPhone,
    delivery_status: sentStatus,
    raw_status: sendRes.ok ? "META_ACCEPTED" : "META_SEND_FAILED",
    provider_message_id: sendRes.ok ? sendRes.messageId : null,
    pdf_attached: true,
    error_detail: sendRes.ok ? null : sendRes.error,
    payload_summary: sendRes.ok
      ? `Sent ${templateName} with ${documentNumber}.pdf (wamid: ${sendRes.messageId}).`
      : `Failed ${templateName}: ${sendRes.error}`,
  });

  return {
    cloudConnected: true,
    confirmationStatus: sentStatus,
    reminderScheduled: true,
    providerMessageId: sendRes.ok ? sendRes.messageId : undefined,
    error: sendRes.ok ? undefined : sendRes.error,
  };
}
