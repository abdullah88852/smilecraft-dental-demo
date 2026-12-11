import crypto from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { FAQS, DENTISTS, TREATMENTS, type FaqItem } from "@/data/clinicData";
import { clinicConfig } from "@/config/clinicConfig";

function assertServerOnly() {
  if (typeof window !== "undefined") {
    throw new Error("Assistant AI engine must only execute on the server.");
  }
}

export type AssistantClassification =
  | "FAQ"
  | "MEDICAL_REFUSAL"
  | "EMERGENCY_ESCALATION"
  | "HANDOFF_REQUEST"
  | "UNKNOWN_UNANSWERED"
  | "PERSONAL_APPT_PRIVACY_GUARD";

export interface ApprovedClinicContext {
  clinicName: string;
  city: string;
  openingHoursText: string;
  addressText: string;
  contactText: string;
  dentistsSummary: string[];
  treatmentsList: string[];
  faqEntries: Array<{
    category: string;
    question: string;
    answer: string;
    keywords: string[];
  }>;
}

export interface AssistantReplyResult {
  replyText: string;
  classification: AssistantClassification;
  shouldTriggerHumanHandoff: boolean;
  shouldLogUnanswered: boolean;
  aiProviderUsed: "gemini" | "openai" | "deterministic_kb";
}

export function getAiProviderStatus(): {
  configured: boolean;
  provider: "gemini" | "openai" | "none";
  model: string | null;
  missingEnv: string[];
} {
  assertServerOnly();
  const geminiKey = process.env.GEMINI_API_KEY?.trim() || "";
  const openaiKey = process.env.OPENAI_API_KEY?.trim() || "";
  if (geminiKey.length > 10) {
    return {
      configured: true,
      provider: "gemini",
      model: process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash",
      missingEnv: [],
    };
  }
  if (openaiKey.length > 10) {
    return {
      configured: true,
      provider: "openai",
      model: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
      missingEnv: [],
    };
  }
  return {
    configured: false,
    provider: "none",
    model: null,
    missingEnv: ["GEMINI_API_KEY (or OPENAI_API_KEY)"],
  };
}

export function hashContactPhone(phoneE164: string): string {
  assertServerOnly();
  return crypto.createHash("sha256").update(phoneE164.trim()).digest("hex");
}

/**
 * Strips phone numbers / email addresses before logging unanswered queries or sending text to an AI provider.
 */
export function sanitizeNonPiiQuestion(raw: string): string {
  return raw
    .replace(/\+?\d[\d\s-]{7,16}\d/g, "[REDACTED_NUMBER]")
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[REDACTED_EMAIL]")
    .trim()
    .slice(0, 600);
}

/**
 * Loads ONLY approved, admin-maintained public clinic information (fallback to fictional KB in Preview Mode).
 */
export async function loadApprovedClinicContext(
  adminDb: SupabaseClient | null
): Promise<ApprovedClinicContext> {
  assertServerOnly();

  if (!adminDb) {
    return {
      clinicName: clinicConfig.clinic.name,
      city: `${clinicConfig.clinic.city}, ${clinicConfig.clinic.region}`,
      openingHoursText: clinicConfig.contact.hours
        .map((h) => `${h.day}: ${h.time}`)
        .join("; "),
      addressText: clinicConfig.contact.addressLine1 || clinicConfig.contact.addressPlaceholder,
      contactText: "Reception contact details will be activated once verified.",
      dentistsSummary: DENTISTS.map((d) => `${d.name} (${d.focusArea})`),
      treatmentsList: TREATMENTS.map((t) => t.name),
      faqEntries: FAQS.map((f: FaqItem) => ({
        category: f.category,
        question: f.question,
        answer: f.answer,
        keywords: f.question.toLowerCase().split(/\s+/),
      })),
    };
  }

  const [{ data: cfg }, { data: dbDentists }, { data: dbFaqs }] = await Promise.all([
    adminDb.from("clinic_configuration").select("*").eq("id", "default").maybeSingle(),
    adminDb
      .from("dentists")
      .select("full_name, specialisation")
      .eq("is_active", true)
      .order("id"),
    adminDb
      .from("approved_faq_knowledge_base")
      .select("category, question, answer, keywords")
      .eq("is_published", true)
      .order("sort_order", { ascending: true }),
  ]);

  const hoursArr = Array.isArray(cfg?.opening_hours) ? cfg.opening_hours : [];
  const openingHoursText =
    hoursArr.length > 0
      ? hoursArr.map((h: { day?: string; time?: string }) => `${h.day}: ${h.time}`).join("; ")
      : "Monday - Saturday: 09:30 AM - 08:00 PM IST; Sunday: Closed";

  const dentistsSummary =
    dbDentists && dbDentists.length > 0
      ? dbDentists.map((d) => `${d.full_name} (${d.specialisation})`)
      : DENTISTS.map((d) => `${d.name} (${d.focusArea})`);

  const faqEntries =
    dbFaqs && dbFaqs.length > 0
      ? dbFaqs.map((f) => ({
          category: f.category,
          question: f.question,
          answer: f.answer,
          keywords: Array.isArray(f.keywords) ? f.keywords : [],
        }))
      : FAQS.map((f: FaqItem) => ({
          category: f.category,
          question: f.question,
          answer: f.answer,
          keywords: f.question.toLowerCase().split(/\s+/),
        }));

  const contactBits = [
    cfg?.contact_phone ? `Phone: ${cfg.contact_phone}` : null,
    cfg?.contact_email ? `Email: ${cfg.contact_email}` : null,
  ].filter(Boolean);

  return {
    clinicName: cfg?.clinic_name || clinicConfig.clinic.name,
    city: cfg?.city || clinicConfig.clinic.city,
    openingHoursText,
    addressText: [cfg?.address_line1, cfg?.address_line2].filter(Boolean).join(", ") ||
      clinicConfig.contact.addressLine1 ||
      clinicConfig.contact.addressPlaceholder,
    contactText:
      contactBits.length > 0
        ? contactBits.join(" | ")
        : "Contact reception via our website or request a human agent here.",
    dentistsSummary,
    treatmentsList: TREATMENTS.map((t) => t.name),
    faqEntries,
  };
}

/**
 * Rule-based Safety Guardrails + Knowledge Retrieval + Optional Server-Side LLM Grounding.
 */
export async function generateSafeAssistantReply(params: {
  rawMessage: string;
  adminDb: SupabaseClient | null;
  preferDeterministicPreview?: boolean;
}): Promise<AssistantReplyResult> {
  assertServerOnly();
  const sanitized = sanitizeNonPiiQuestion(params.rawMessage);
  const q = sanitized.toLowerCase();
  const ctx = await loadApprovedClinicContext(params.adminDb);

  // 1. EMERGENCY SYMPTOMS (Never use chatbot triage — direct to immediate emergency care + staff handoff)
  if (
    /(severe\s+pain|uncontrolled\s+bleeding|heavy\s+bleeding|facial\s+swelling|difficulty\s+breathing|difficulty\s+swallowing|knocked\s+out\s+tooth|jaw\s+trauma|high\s+fever)/.test(
      q
    )
  ) {
    return {
      replyText:
        "If you are experiencing severe swelling, heavy bleeding, breathing/swallowing difficulty, trauma, or acute emergency symptoms, please do not wait for a chatbot response—seek immediate emergency dental or medical care right away. Would you also like me to notify clinic reception for urgent assistance? Reply TALK TO RECEPTION.",
      classification: "EMERGENCY_ESCALATION",
      shouldTriggerHumanHandoff: false,
      shouldLogUnanswered: false,
      aiProviderUsed: "deterministic_kb",
    };
  }

  // 2. EXPLICIT HUMAN HANDOFF REQUEST
  if (
    /(talk\s+to\s+reception|human\s+agent|talk\s+to\s+(a\s+)?human|real\s+person|speak\s+to\s+(staff|reception|someone)|receptionist\s+please|agent\s+handoff)/.test(
      q
    )
  ) {
    return {
      replyText:
        "I have paused automated replies and handed this conversation over to our clinic reception team. A human staff member will follow up with you shortly.",
      classification: "HANDOFF_REQUEST",
      shouldTriggerHumanHandoff: true,
      shouldLogUnanswered: false,
      aiProviderUsed: "deterministic_kb",
    };
  }

  // 3. MEDICAL DIAGNOSIS, MEDICATION, OR PERSONAL TREATMENT PLAN REFUSAL
  if (
    /(what\s+disease|diagnos|which\s+medicine|what\s+medicine|tablet|antibiotic|painkiller|pain\s*killer|prescrib|best\s+treatment\s+for\s+me|do\s+i\s+need\s+(a\s+)?root\s+canal|do\s+i\s+have\s+(a\s+)?cavity|toothache|tooth\s+pain|bleeding\s+gum|swollen|pus|infection|recommend\s+(a\s+)?treatment|cure\s+for)/.test(
      q
    )
  ) {
    return {
      replyText:
        "Only a qualified dentist can examine your teeth, diagnose symptoms, prescribe medication, or recommend a personal treatment plan after an in-person clinical evaluation. If you would like reception to help arrange an appointment or answer general desk queries, please reply TALK TO RECEPTION.",
      classification: "MEDICAL_REFUSAL",
      shouldTriggerHumanHandoff: false,
      shouldLogUnanswered: false,
      aiProviderUsed: "deterministic_kb",
    };
  }

  // 4. PERSONAL APPOINTMENT PRIVACY GUARD (Never expose appointment data without verification)
  if (
    /(my\s+appointment|my\s+booking|check\s+my\s+status|sc-\d|my\s+token|confirm\s+my\s+slot|cancel\s+my\s+appointment)/.test(
      q
    )
  ) {
    return {
      replyText:
        "For your privacy, I cannot display personal appointment status directly in unverified chat messages. Please use the secure Patient Status Lookup page (/confirmation) with both your Booking Reference and registered mobile number, or reply TALK TO RECEPTION for verified staff assistance.",
      classification: "PERSONAL_APPT_PRIVACY_GUARD",
      shouldTriggerHumanHandoff: false,
      shouldLogUnanswered: false,
      aiProviderUsed: "deterministic_kb",
    };
  }

  // 5. DETERMINISTIC APPROVED KNOWLEDGE BASE MATCHING (Hours, Address, Booking, Payment, Treatments, Dentists, Cancel)
  if (/(time|open|close|closing|hour|timing|sunday|working\s+days)/.test(q)) {
    return {
      replyText: `Please check our current clinic timings for ${ctx.clinicName}: ${ctx.openingHoursText}.`,
      classification: "FAQ",
      shouldTriggerHumanHandoff: false,
      shouldLogUnanswered: false,
      aiProviderUsed: "deterministic_kb",
    };
  }

  if (/(address|location|where\s+are\s+you|direction|map|hyderabad|reach\s+reception|contact|phone|email)/.test(q)) {
    return {
      replyText: `${ctx.clinicName} (${ctx.city}) — Address: ${ctx.addressText}. Contact: ${ctx.contactText}`,
      classification: "FAQ",
      shouldTriggerHumanHandoff: false,
      shouldLogUnanswered: false,
      aiProviderUsed: "deterministic_kb",
    };
  }

  if (/(book|booking|appointment|schedule|request\s+visit)/.test(q)) {
    return {
      replyText:
        "You can submit your appointment request through our website (click 'Book Appointment' to choose your preferred dentist or Any Available Dentist, patient details, and requested date) or contact our reception team. Reception confirms your exact dentist, time slot, and token number after review.",
      classification: "FAQ",
      shouldTriggerHumanHandoff: false,
      shouldLogUnanswered: false,
      aiProviderUsed: "deterministic_kb",
    };
  }

  if (/(cancel|cancellation|reschedule)/.test(q)) {
    return {
      replyText:
        "To cancel or reschedule an appointment, reply TALK TO RECEPTION and share your Booking Reference with our clinic staff so reception can update your slot and send an updated confirmation.",
      classification: "FAQ",
      shouldTriggerHumanHandoff: false,
      shouldLogUnanswered: false,
      aiProviderUsed: "deterministic_kb",
    };
  }

  if (/(pay|payment|fee|price|cost|razorpay|upi|cash|online\s+pay)/.test(q)) {
    return {
      replyText:
        "SmileCraft Dental Studio uses a Payment at Clinic policy (Cash, UPI, or Card after your visit—no online pre-payment required). Exact treatment fee estimates depend on clinical examination and are explained in person beforehand.",
      classification: "FAQ",
      shouldTriggerHumanHandoff: false,
      shouldLogUnanswered: false,
      aiProviderUsed: "deterministic_kb",
    };
  }

  if (/(dentist|doctor|specialist|specialisation|team)/.test(q)) {
    return {
      replyText: `Verified clinic profiles at ${ctx.clinicName}: ${ctx.dentistsSummary.join("; ")}.`,
      classification: "FAQ",
      shouldTriggerHumanHandoff: false,
      shouldLogUnanswered: false,
      aiProviderUsed: "deterministic_kb",
    };
  }

  if (/(treatment|service|available|cleaning|implant|braces|aligner|whitening|crown|pediatric|root\s+canal)/.test(q)) {
    return {
      replyText: `Our clinic offers general information and consultations across the following services: ${ctx.treatmentsList.join(", ")}. Suitability is always determined by a qualified dentist in person.`,
      classification: "FAQ",
      shouldTriggerHumanHandoff: false,
      shouldLogUnanswered: false,
      aiProviderUsed: "deterministic_kb",
    };
  }

  // Check admin-managed published FAQ rows by keyword / question overlap
  const tokens = q.split(/\W+/).filter((w) => w.length >= 4);
  let bestFaq: (typeof ctx.faqEntries)[number] | null = null;
  let bestScore = 0;

  for (const faq of ctx.faqEntries) {
    const hay = `${faq.question} ${faq.keywords.join(" ")}`.toLowerCase();
    let score = 0;
    for (const tok of tokens) {
      if (hay.includes(tok)) score++;
    }
    if (score > bestScore) {
      bestScore = score;
      bestFaq = faq;
    }
  }

  if (bestFaq && bestScore >= 2) {
    return {
      replyText: bestFaq.answer,
      classification: "FAQ",
      shouldTriggerHumanHandoff: false,
      shouldLogUnanswered: false,
      aiProviderUsed: "deterministic_kb",
    };
  }

  // 6. OPTIONAL SERVER-SIDE AI MODEL GROUNDED STRICTLY IN APPROVED CLINIC JSON
  const aiStatus = getAiProviderStatus();
  if (aiStatus.configured && !params.preferDeterministicPreview) {
    const llmReply = await queryGroundedServerLlm({
      provider: aiStatus.provider as "gemini" | "openai",
      model: aiStatus.model!,
      sanitizedQuestion: sanitized,
      clinicContext: ctx,
    });

    if (llmReply && !llmReply.includes("NEED_RECEPTION")) {
      return {
        replyText: llmReply,
        classification: "FAQ",
        shouldTriggerHumanHandoff: false,
        shouldLogUnanswered: false,
        aiProviderUsed: aiStatus.provider as "gemini" | "openai",
      };
    }
  }

  // 7. UNKNOWN QUESTION -> SAFE RECEPTION REFERRAL + UNANSWERED LOG
  return {
    replyText:
      "I only have verified clinic schedule, dentist directory, treatment overview, and booking information—I do not have an approved answer for that specific question. Reply TALK TO RECEPTION to connect with our clinic staff directly.",
    classification: "UNKNOWN_UNANSWERED",
    shouldTriggerHumanHandoff: false,
    shouldLogUnanswered: true,
    aiProviderUsed: "deterministic_kb",
  };
}

async function queryGroundedServerLlm(params: {
  provider: "gemini" | "openai";
  model: string;
  sanitizedQuestion: string;
  clinicContext: ApprovedClinicContext;
}): Promise<string | null> {
  const systemPrompt = [
    "You are the SmileCraft Dental Studio clinic information assistant on WhatsApp.",
    "STRICT SAFETY RULES:",
    "1. Answer ONLY general clinic operations, hours, address, verified dentists/specialisations, treatment list, booking, and pay-at-clinic policy using ONLY the APPROVED_CLINIC_DATA below.",
    "2. NEVER diagnose dental conditions, prescribe medications, quote unverified fees, invent dentist qualifications, or recommend personal treatments.",
    "3. If a question cannot be answered strictly from APPROVED_CLINIC_DATA, output exact text: NEED_RECEPTION",
    "4. Keep replies polite, factual, concise (under 65 words).",
    "",
    `APPROVED_CLINIC_DATA: ${JSON.stringify(params.clinicContext)}`,
  ].join("\n");

  try {
    if (params.provider === "gemini") {
      const apiKey = process.env.GEMINI_API_KEY!.trim();
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(params.model)}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: "user", parts: [{ text: params.sanitizedQuestion }] }],
            generationConfig: { temperature: 0.1, maxOutputTokens: 180 },
          }),
        }
      );
      if (!res.ok) return null;
      const json = await res.json();
      return json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
    }

    const openAiKey = process.env.OPENAI_API_KEY!.trim();
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${openAiKey}`,
      },
      body: JSON.stringify({
        model: params.model,
        temperature: 0.1,
        max_tokens: 180,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: params.sanitizedQuestion },
        ],
      }),
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  }
}
