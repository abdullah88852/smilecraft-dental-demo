import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireStaffSession, writeAuditLog } from "@/lib/auth/staffSession";
import {
  generateSafeAssistantReply,
  getAiProviderStatus,
} from "@/lib/whatsapp/assistantEngine";
import {
  isWhatsAppCloudConfigured,
  sendWhatsAppTextMessage,
} from "@/lib/whatsapp/cloudApi";

const AssistantActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("upsert_faq"),
    id: z.string().uuid().optional(),
    category: z.string().trim().min(2).max(80),
    question: z.string().trim().min(5).max(300),
    answer: z.string().trim().min(5).max(2000),
    keywords: z.array(z.string().trim().min(1)).default([]),
    isPublished: z.boolean().default(true),
    sortOrder: z.coerce.number().int().min(0).max(999).default(10),
  }),
  z.object({
    action: z.literal("toggle_faq"),
    id: z.string().uuid(),
    isPublished: z.boolean(),
  }),
  z.object({
    action: z.literal("delete_faq"),
    id: z.string().uuid(),
  }),
  z.object({
    action: z.literal("reply_human"),
    conversationId: z.string().uuid(),
    messageText: z.string().trim().min(1).max(2000),
  }),
  z.object({
    action: z.literal("set_handoff_status"),
    conversationId: z.string().uuid(),
    handoffStatus: z.enum(["BOT_ACTIVE", "HUMAN_HANDOFF", "RESOLVED"]),
  }),
  z.object({
    action: z.literal("resolve_unanswered"),
    id: z.string().uuid(),
    resolutionStatus: z.enum(["ADDED_TO_FAQ", "DISMISSED"]),
  }),
  z.object({
    action: z.literal("preview_chat"),
    messageText: z.string().trim().min(1).max(600),
    simulateHumanPause: z.boolean().optional().default(false),
  }),
]);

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
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = AssistantActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid assistant action." },
      { status: 400 }
    );
  }

  const { staff, adminDb } = session;
  const input = parsed.data;

  if (input.action === "upsert_faq") {
    const payload = {
      category: input.category,
      question: input.question,
      answer: input.answer,
      keywords: input.keywords,
      is_published: input.isPublished,
      sort_order: input.sortOrder,
      updated_by: staff.id,
    };

    const { data, error } = input.id
      ? await adminDb
          .from("approved_faq_knowledge_base")
          .update(payload)
          .eq("id", input.id)
          .select("*")
          .single()
      : await adminDb
          .from("approved_faq_knowledge_base")
          .insert(payload)
          .select("*")
          .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await writeAuditLog({
      adminDb,
      actorStaffId: staff.id,
      actorRole: staff.role,
      action: input.id ? "FAQ_ENTRY_UPDATED" : "FAQ_ENTRY_CREATED",
      entityType: "approved_faq_knowledge_base",
      entityId: data.id,
      details: { category: input.category, isPublished: input.isPublished },
    });

    return NextResponse.json({ ok: true, faq: data });
  }

  if (input.action === "toggle_faq") {
    const { data, error } = await adminDb
      .from("approved_faq_knowledge_base")
      .update({ is_published: input.isPublished, updated_by: staff.id })
      .eq("id", input.id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await writeAuditLog({
      adminDb,
      actorStaffId: staff.id,
      actorRole: staff.role,
      action: input.isPublished ? "FAQ_ACTIVATED" : "FAQ_DEACTIVATED",
      entityType: "approved_faq_knowledge_base",
      entityId: input.id,
    });

    return NextResponse.json({ ok: true, faq: data });
  }

  if (input.action === "delete_faq") {
    if (!["owner", "administrator"].includes(staff.role)) {
      return NextResponse.json(
        { error: "Only Owner or Administrator can delete FAQ records." },
        { status: 403 }
      );
    }
    const { error } = await adminDb
      .from("approved_faq_knowledge_base")
      .delete()
      .eq("id", input.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    await writeAuditLog({
      adminDb,
      actorStaffId: staff.id,
      actorRole: staff.role,
      action: "FAQ_DELETED",
      entityType: "approved_faq_knowledge_base",
      entityId: input.id,
    });
    return NextResponse.json({ ok: true });
  }

  if (input.action === "set_handoff_status") {
    const { data, error } = await adminDb
      .from("whatsapp_conversations")
      .update({
        handoff_status: input.handoffStatus,
        assigned_staff_id:
          input.handoffStatus === "HUMAN_HANDOFF" ? staff.id : null,
      })
      .eq("id", input.conversationId)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await writeAuditLog({
      adminDb,
      actorStaffId: staff.id,
      actorRole: staff.role,
      action: "WHATSAPP_HANDOFF_STATUS_UPDATED",
      entityType: "whatsapp_conversations",
      entityId: input.conversationId,
      details: { handoffStatus: input.handoffStatus },
    });

    return NextResponse.json({ ok: true, conversation: data });
  }

  if (input.action === "reply_human") {
    const { data: conv } = await adminDb
      .from("whatsapp_conversations")
      .select("*")
      .eq("id", input.conversationId)
      .maybeSingle();

    if (!conv) {
      return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    }

    const cloudConnected = isWhatsAppCloudConfigured();
    let providerMessageId: string | null = null;
    let deliveryStatus: "SENT" | "FAILED" | "PREVIEW_ONLY" = "PREVIEW_ONLY";

    if (cloudConnected) {
      const sendRes = await sendWhatsAppTextMessage({
        toE164: conv.contact_e164,
        bodyText: input.messageText,
      });
      if (sendRes.ok) {
        providerMessageId = sendRes.messageId;
        deliveryStatus = "SENT";
      } else {
        deliveryStatus = "FAILED";
      }
    }

    const { data: msgRow, error: msgErr } = await adminDb
      .from("whatsapp_conversation_messages")
      .insert({
        conversation_id: conv.id,
        direction: "OUTBOUND_HUMAN",
        message_text: input.messageText,
        classification: "HUMAN_AGENT_REPLY",
        provider_message_id: providerMessageId,
        delivery_status: deliveryStatus,
        ai_provider: "human_staff",
      })
      .select("*")
      .single();

    if (msgErr) {
      return NextResponse.json({ error: msgErr.message }, { status: 500 });
    }

    await adminDb
      .from("whatsapp_conversations")
      .update({
        handoff_status: "HUMAN_HANDOFF",
        assigned_staff_id: staff.id,
        last_message_at: new Date().toISOString(),
        last_message_preview: input.messageText.slice(0, 140),
      })
      .eq("id", conv.id);

    await writeAuditLog({
      adminDb,
      actorStaffId: staff.id,
      actorRole: staff.role,
      action: "WHATSAPP_HUMAN_REPLY_SENT",
      entityType: "whatsapp_conversations",
      entityId: conv.id,
      details: { deliveryStatus, providerMessageId },
    });

    return NextResponse.json({
      ok: true,
      message: msgRow,
      cloudConnected,
    });
  }

  if (input.action === "resolve_unanswered") {
    const { error } = await adminDb
      .from("assistant_unanswered_questions")
      .update({ resolution_status: input.resolutionStatus })
      .eq("id", input.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  // Admin Demo/Preview Sandbox
  if (input.simulateHumanPause) {
    return NextResponse.json({
      ok: true,
      preview: {
        replyText:
          "[Conversation is currently in HUMAN HANDOFF mode — automated chatbot replies are paused until staff releases the handoff.]",
        classification: "HANDOFF_REQUEST",
        shouldTriggerHumanHandoff: true,
        shouldLogUnanswered: false,
        aiProviderUsed: "deterministic_kb",
      },
      aiStatus: getAiProviderStatus(),
      whatsappConnected: isWhatsAppCloudConfigured(),
    });
  }

  const preview = await generateSafeAssistantReply({
    rawMessage: input.messageText,
    adminDb,
  });

  return NextResponse.json({
    ok: true,
    preview,
    aiStatus: getAiProviderStatus(),
    whatsappConnected: isWhatsAppCloudConfigured(),
  });
}
