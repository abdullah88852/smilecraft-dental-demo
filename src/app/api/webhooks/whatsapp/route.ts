import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { hasServiceRoleConfig } from "@/lib/supabase/config";
import {
  getWhatsAppServerConfig,
  isWhatsAppCloudConfigured,
  sendWhatsAppTextMessage,
  verifyMetaWebhookSignature,
} from "@/lib/whatsapp/cloudApi";
import { maskPhoneNumber } from "@/lib/whatsapp/automationService";
import {
  generateSafeAssistantReply,
  hashContactPhone,
  sanitizeNonPiiQuestion,
} from "@/lib/whatsapp/assistantEngine";

function timingSafeMatch(a: string, b: string): boolean {
  if (!a || !b) return false;
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Meta WhatsApp Business Platform Webhook Verification Handshake.
 */
export async function GET(request: NextRequest) {
  const mode = request.nextUrl.searchParams.get("hub.mode") || "";
  const token = request.nextUrl.searchParams.get("hub.verify_token") || "";
  const challenge = request.nextUrl.searchParams.get("hub.challenge") || "";

  const { webhookVerifyToken } = getWhatsAppServerConfig();
  if (!webhookVerifyToken) {
    return NextResponse.json(
      { error: "WHATSAPP_WEBHOOK_VERIFY_TOKEN is not configured." },
      { status: 503 }
    );
  }

  if (mode === "subscribe" && timingSafeMatch(token, webhookVerifyToken)) {
    return new NextResponse(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  return NextResponse.json({ error: "Forbidden verification token." }, { status: 403 });
}

/**
 * Incoming WhatsApp Messages & Outgoing Status Webhooks with Signature & Idempotency Checks.
 */
export async function POST(request: NextRequest) {
  if (!hasServiceRoleConfig()) {
    return NextResponse.json(
      { error: "Supabase backend not configured." },
      { status: 503 }
    );
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-hub-signature-256");

  if (!verifyMetaWebhookSignature(rawBody, signature)) {
    return NextResponse.json(
      { error: "Invalid or missing X-Hub-Signature-256 header." },
      { status: 401 }
    );
  }

  const adminDb = createSupabaseAdminClient();
  if (!adminDb) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  let body: {
    entry?: Array<{
      changes?: Array<{
        value?: {
          statuses?: Array<{
            id?: string;
            status?: string;
            timestamp?: string;
            recipient_id?: string;
            errors?: Array<{ title?: string; message?: string; code?: number }>;
          }>;
          messages?: Array<{
            id?: string;
            from?: string;
            timestamp?: string;
            type?: string;
            text?: { body?: string };
          }>;
        };
      }>;
    }>;
  };

  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Malformed JSON payload." }, { status: 400 });
  }

  let processedCount = 0;
  let duplicatesIgnored = 0;

  for (const entry of body.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const value = change.value;
      if (!value) continue;

      // 1. Outgoing Status Updates (sent, delivered, read, failed)
      for (const st of value.statuses ?? []) {
        if (!st.id || !st.status) continue;
        const webhookKey = `status:${st.id}:${st.status}:${st.timestamp || "0"}`;

        // Idempotency check
        const { error: eventInsErr } = await adminDb
          .from("whatsapp_webhook_events")
          .insert({
            webhook_key: webhookKey,
            event_type: "status",
            from_e164: st.recipient_id ? `+${st.recipient_id}` : null,
            provider_message_id: st.id,
            status_value: st.status,
            signature_verified: true,
            payload: st,
          });

        if (eventInsErr?.code === "23505") {
          duplicatesIgnored++;
          continue;
        }

        const { data: jobRow } = await adminDb
          .from("notification_jobs")
          .select("id, appointment_id, retry_count")
          .eq("provider_message_id", st.id)
          .maybeSingle();

        const mappedDelivery =
          st.status === "sent"
            ? "SENT"
            : st.status === "delivered"
            ? "DELIVERED"
            : st.status === "read"
            ? "READ"
            : st.status === "failed"
            ? "FAILED"
            : "SENT";

        const errText =
          st.errors?.map((e) => `${e.code || ""} ${e.title || e.message || ""}`).join("; ") ||
          null;

        if (jobRow) {
          const nextJobStatus = mappedDelivery === "FAILED" ? "FAILED" : "SENT";
          await adminDb
            .from("notification_jobs")
            .update({
              status: nextJobStatus,
              last_error: errText,
              next_retry_at:
                mappedDelivery === "FAILED" && (jobRow.retry_count ?? 0) < 3
                  ? new Date(Date.now() + 5 * 60_000).toISOString()
                  : null,
            })
            .eq("id", jobRow.id);
        }

        await adminDb.from("notification_delivery_logs").insert({
          notification_job_id: jobRow?.id ?? null,
          appointment_id: jobRow?.appointment_id ?? null,
          recipient_masked: maskPhoneNumber(st.recipient_id ? `+${st.recipient_id}` : ""),
          delivery_status: mappedDelivery,
          raw_status: st.status,
          provider_message_id: st.id,
          webhook_event_id: webhookKey,
          event_direction: "STATUS_WEBHOOK",
          error_detail: errText,
          payload_summary: `Meta webhook status: ${st.status.toUpperCase()} (${st.id})`,
        });

        processedCount++;
      }

      // 2. Incoming Patient Replies + STOP Consent Opt-Out Handling
      for (const msg of value.messages ?? []) {
        if (!msg.id || !msg.from) continue;
        const webhookKey = `msg:${msg.id}`;
        const fromE164 = msg.from.startsWith("+") ? msg.from : `+${msg.from}`;
        const textBody = msg.text?.body?.trim() || `[${msg.type || "message"}]`;

        const { error: msgErr } = await adminDb
          .from("whatsapp_webhook_events")
          .insert({
            webhook_key: webhookKey,
            event_type: "inbound_message",
            from_e164: fromE164,
            provider_message_id: msg.id,
            message_body: textBody,
            signature_verified: true,
            payload: msg,
          });

        if (msgErr?.code === "23505") {
          duplicatesIgnored++;
          continue;
        }

        const isOptOut = /^(stop|unsubscribe|opt\s*out|cancel\s*updates)$/i.test(textBody);
        const { data: patientsMatched } = await adminDb
          .from("patients")
          .select("id")
          .eq("mobile_e164", fromE164);

        if (isOptOut && patientsMatched && patientsMatched.length > 0) {
          for (const pat of patientsMatched) {
            await adminDb.from("communication_consent_records").insert({
              patient_id: pat.id,
              whatsapp_updates_consent: false,
              post_visit_followup_consent: false,
              consent_source: "whatsapp_stop_webhook",
            });
            await adminDb
              .from("notification_jobs")
              .update({
                status: "CANCELLED",
                last_error: "Cancelled via patient WhatsApp STOP webhook.",
              })
              .eq("patient_id", pat.id)
              .in("status", ["QUEUED", "DUE"]);
            await adminDb
              .from("follow_up_schedules")
              .update({ status: "CANCELLED" })
              .eq("patient_id", pat.id)
              .eq("status", "SCHEDULED");
          }
        }

        await adminDb.from("notification_delivery_logs").insert({
          recipient_masked: maskPhoneNumber(fromE164),
          delivery_status: "DELIVERED",
          raw_status: isOptOut ? "INBOUND_OPT_OUT_STOP" : "INBOUND_REPLY",
          provider_message_id: msg.id,
          webhook_event_id: webhookKey,
          event_direction: "INBOUND",
          payload_summary: isOptOut
            ? "Patient sent STOP — future reminders & follow-ups suppressed."
            : `Inbound WhatsApp message routed (${msg.type || "text"}).`,
        });

        // 3. AI Clinic Information Assistant + Human Handoff Routing
        if (!isOptOut) {
          const contactHash = hashContactPhone(fromE164);
          const contactMasked = maskPhoneNumber(fromE164);
          const safeInboundPreview = sanitizeNonPiiQuestion(textBody);

          const { data: existingConv } = await adminDb
            .from("whatsapp_conversations")
            .select("id, handoff_status")
            .eq("contact_hash", contactHash)
            .maybeSingle();

          let convId = existingConv?.id;
          let handoffStatus = existingConv?.handoff_status || "BOT_ACTIVE";

          if (!convId) {
            const { data: createdConv } = await adminDb
              .from("whatsapp_conversations")
              .insert({
                contact_hash: contactHash,
                contact_masked: contactMasked,
                contact_e164: fromE164,
                handoff_status: "BOT_ACTIVE",
                last_message_preview: safeInboundPreview.slice(0, 140),
              })
              .select("id, handoff_status")
              .single();
            convId = createdConv?.id;
            handoffStatus = createdConv?.handoff_status || "BOT_ACTIVE";
          } else {
            // Re-open RESOLVED threads as BOT_ACTIVE; preserve active HUMAN_HANDOFF
            const nextStatus =
              handoffStatus === "RESOLVED" ? "BOT_ACTIVE" : handoffStatus;
            await adminDb
              .from("whatsapp_conversations")
              .update({
                handoff_status: nextStatus,
                last_message_at: new Date().toISOString(),
                last_message_preview: safeInboundPreview.slice(0, 140),
              })
              .eq("id", convId);
            handoffStatus = nextStatus;
          }

          if (convId) {
            await adminDb.from("whatsapp_conversation_messages").insert({
              conversation_id: convId,
              direction: "INBOUND",
              message_text: safeInboundPreview,
              classification: "FAQ",
              provider_message_id: msg.id,
              delivery_status: "DELIVERED",
            });

            // CRITICAL: Stop automated bot replies while conversation is handed to a human
            if (handoffStatus !== "HUMAN_HANDOFF") {
              const botReply = await generateSafeAssistantReply({
                rawMessage: textBody,
                adminDb,
              });

              if (botReply.shouldTriggerHumanHandoff) {
                await adminDb
                  .from("whatsapp_conversations")
                  .update({
                    handoff_status: "HUMAN_HANDOFF",
                    handoff_requested_at: new Date().toISOString(),
                  })
                  .eq("id", convId);
              }

              if (botReply.shouldLogUnanswered) {
                await adminDb.from("assistant_unanswered_questions").insert({
                  conversation_id: convId,
                  question_summary: safeInboundPreview,
                  classification: botReply.classification,
                  resolution_status: "OPEN",
                });
              }

              let botWamid: string | null = null;
              let botDelivery: "SENT" | "FAILED" | "PREVIEW_ONLY" = "PREVIEW_ONLY";

              if (isWhatsAppCloudConfigured()) {
                const sendRes = await sendWhatsAppTextMessage({
                  toE164: fromE164,
                  bodyText: botReply.replyText,
                });
                if (sendRes.ok) {
                  botWamid = sendRes.messageId;
                  botDelivery = "SENT";
                } else {
                  botDelivery = "FAILED";
                }
              }

              await adminDb.from("whatsapp_conversation_messages").insert({
                conversation_id: convId,
                direction: "OUTBOUND_BOT",
                message_text: botReply.replyText,
                classification: botReply.classification,
                provider_message_id: botWamid,
                delivery_status: botDelivery,
                ai_provider: botReply.aiProviderUsed,
              });
            }
          }
        }

        processedCount++;
      }
    }
  }

  return NextResponse.json({
    ok: true,
    processedCount,
    duplicatesIgnored,
  });
}
