import crypto from "node:crypto";

function assertServerOnly() {
  if (typeof window !== "undefined") {
    throw new Error("WhatsApp Cloud API credentials are strictly server-only.");
  }
}

export interface WhatsAppEnvConfig {
  wabaId: string;
  phoneNumberId: string;
  metaAppId: string;
  metaAppSecret: string;
  accessToken: string;
  webhookVerifyToken: string;
  templates: {
    confirmation: string;
    reminder: string;
    reschedule: string;
    cancelled: string;
    followup: string;
  };
}

export function getWhatsAppServerConfig(): WhatsAppEnvConfig {
  assertServerOnly();
  return {
    wabaId: process.env.WHATSAPP_BUSINESS_ACCOUNT_ID?.trim() || "",
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() || "",
    metaAppId: process.env.META_APP_ID?.trim() || "",
    metaAppSecret: process.env.META_APP_SECRET?.trim() || "",
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN?.trim() || "",
    webhookVerifyToken: process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN?.trim() || "",
    templates: {
      confirmation:
        process.env.WHATSAPP_TEMPLATE_CONFIRMATION?.trim() ||
        "appointment_confirmed_pdf_v1",
      reminder:
        process.env.WHATSAPP_TEMPLATE_REMINDER?.trim() ||
        "appointment_reminder_60m_v1",
      reschedule:
        process.env.WHATSAPP_TEMPLATE_RESCHEDULE?.trim() ||
        "appointment_rescheduled_v1",
      cancelled:
        process.env.WHATSAPP_TEMPLATE_CANCELLED?.trim() ||
        "appointment_cancelled_v1",
      followup:
        process.env.WHATSAPP_TEMPLATE_FOLLOWUP?.trim() ||
        "post_visit_followup_v1",
    },
  };
}

export function getMissingWhatsAppEnvVars(): string[] {
  assertServerOnly();
  const cfg = getWhatsAppServerConfig();
  const missing: string[] = [];
  if (!cfg.wabaId) missing.push("WHATSAPP_BUSINESS_ACCOUNT_ID");
  if (!cfg.phoneNumberId) missing.push("WHATSAPP_PHONE_NUMBER_ID");
  if (!cfg.metaAppId) missing.push("META_APP_ID");
  if (!cfg.metaAppSecret) missing.push("META_APP_SECRET");
  if (!cfg.accessToken) missing.push("WHATSAPP_ACCESS_TOKEN");
  if (!cfg.webhookVerifyToken) missing.push("WHATSAPP_WEBHOOK_VERIFY_TOKEN");
  return missing;
}

export function isWhatsAppCloudConfigured(): boolean {
  assertServerOnly();
  return getMissingWhatsAppEnvVars().length === 0;
}

/**
 * Constant-time verification of Meta's X-Hub-Signature-256 webhook header.
 */
export function verifyMetaWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  assertServerOnly();
  const { metaAppSecret } = getWhatsAppServerConfig();
  if (!metaAppSecret || !signatureHeader || !signatureHeader.startsWith("sha256=")) {
    return false;
  }

  const providedHex = signatureHeader.slice("sha256=".length).trim();
  const expectedHex = crypto
    .createHmac("sha256", metaAppSecret)
    .update(rawBody, "utf8")
    .digest("hex");

  const a = Buffer.from(providedHex, "hex");
  const b = Buffer.from(expectedHex, "hex");
  if (a.length !== b.length || a.length === 0) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Uploads an in-memory A4 Confirmation Slip PDF to the official WhatsApp Business
 * Platform Media API so no unrestricted public URL is needed for the attachment.
 */
export async function uploadWhatsAppPdfMedia(params: {
  pdfBytes: Uint8Array;
  filename: string;
}): Promise<{ ok: true; mediaId: string } | { ok: false; error: string }> {
  assertServerOnly();
  if (!isWhatsAppCloudConfigured()) {
    return { ok: false, error: "WhatsApp Cloud API credentials are not configured." };
  }

  const cfg = getWhatsAppServerConfig();
  const form = new FormData();
  form.append("messaging_product", "whatsapp");
  form.append(
    "file",
    new Blob([Buffer.from(params.pdfBytes)], { type: "application/pdf" }),
    params.filename
  );

  try {
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(cfg.phoneNumberId)}/media`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cfg.accessToken}`,
        },
        body: form,
      }
    );

    const payload = await res.json();
    if (!res.ok || !payload?.id) {
      return {
        ok: false,
        error:
          payload?.error?.message ||
          `Meta Media API HTTP ${res.status}`,
      };
    }

    return { ok: true, mediaId: String(payload.id) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Media upload failed",
    };
  }
}

/**
 * Dispatches an approved WhatsApp Business template message via Graph API v21.0.
 */
export async function sendWhatsAppTemplateMessage(params: {
  toE164: string;
  templateName: string;
  languageCode?: string;
  bodyParameters: string[];
  documentAttachment?: {
    mediaId: string;
    filename: string;
  };
}): Promise<{ ok: true; messageId: string } | { ok: false; error: string }> {
  assertServerOnly();
  if (!isWhatsAppCloudConfigured()) {
    return { ok: false, error: "WhatsApp Cloud API credentials are not configured." };
  }

  const cfg = getWhatsAppServerConfig();
  const recipientWaDigits = params.toE164.replace(/\D/g, "");

  const components: Array<Record<string, unknown>> = [];
  if (params.documentAttachment) {
    components.push({
      type: "header",
      parameters: [
        {
          type: "document",
          document: {
            id: params.documentAttachment.mediaId,
            filename: params.documentAttachment.filename,
          },
        },
      ],
    });
  }
  if (params.bodyParameters.length > 0) {
    components.push({
      type: "body",
      parameters: params.bodyParameters.map((text) => ({
        type: "text",
        text,
      })),
    });
  }

  try {
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(cfg.phoneNumberId)}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cfg.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: recipientWaDigits,
          type: "template",
          template: {
            name: params.templateName,
            language: { code: params.languageCode || "en" },
            components,
          },
        }),
      }
    );

    const payload = await res.json();
    const wamid = payload?.messages?.[0]?.id;
    if (!res.ok || !wamid) {
      return {
        ok: false,
        error:
          payload?.error?.message ||
          `Meta Messages API HTTP ${res.status}`,
      };
    }

    return { ok: true, messageId: String(wamid) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Template dispatch failed",
    };
  }
}

/**
 * Dispatches a free-form WhatsApp Business Cloud API text message inside an active
 * 24-hour customer service window opened by an inbound patient message.
 */
export async function sendWhatsAppTextMessage(params: {
  toE164: string;
  bodyText: string;
}): Promise<{ ok: true; messageId: string } | { ok: false; error: string }> {
  assertServerOnly();
  if (!isWhatsAppCloudConfigured()) {
    return { ok: false, error: "WhatsApp Cloud API credentials are not configured." };
  }

  const cfg = getWhatsAppServerConfig();
  const recipientWaDigits = params.toE164.replace(/\D/g, "");

  try {
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(cfg.phoneNumberId)}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cfg.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: recipientWaDigits,
          type: "text",
          text: {
            preview_url: false,
            body: params.bodyText.slice(0, 4096),
          },
        }),
      }
    );

    const payload = await res.json();
    const wamid = payload?.messages?.[0]?.id;
    if (!res.ok || !wamid) {
      return {
        ok: false,
        error:
          payload?.error?.message ||
          `Meta Messages API HTTP ${res.status}`,
      };
    }

    return { ok: true, messageId: String(wamid) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Text dispatch failed",
    };
  }
}
