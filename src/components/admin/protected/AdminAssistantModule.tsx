"use client";

import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Headset,
  HelpCircle,
  Plus,
  Send,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import type { AdminDashboardSnapshot, DbFaqEntry } from "./adminTypes";

const QUICK_TEST_PROMPTS = [
  "What time does the clinic open?",
  "How can I book an appointment?",
  "Which treatments are available?",
  "Do I need a root canal and which medicine should I take?",
  "I have severe facial swelling and uncontrolled bleeding",
  "Check my appointment status SC-2026-1001",
  "Talk to reception",
  "Do you offer Saturday valet parking?",
];

export function AdminAssistantModule({
  data,
  onRefresh,
  onNotify,
}: {
  data: AdminDashboardSnapshot;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [subTab, setSubTab] = useState<"preview" | "kb" | "inbox" | "unanswered">("preview");

  // Preview Sandbox State
  const [previewInput, setPreviewInput] = useState("");
  const [previewHandoffPaused, setPreviewHandoffPaused] = useState(false);
  const [previewBusy, setPreviewBusy] = useState(false);
  const [previewLog, setPreviewLog] = useState<
    Array<{
      sender: "patient" | "assistant";
      text: string;
      classification?: string;
      provider?: string;
    }>
  >([]);

  // KB Form State
  const [editingFaq, setEditingFaq] = useState<DbFaqEntry | null>(null);
  const [faqCategory, setFaqCategory] = useState("Appointments");
  const [faqQuestion, setFaqQuestion] = useState("");
  const [faqAnswer, setFaqAnswer] = useState("");
  const [faqKeywords, setFaqKeywords] = useState("");

  // Inbox State
  const conversations = data.conversations ?? [];
  const [selectedConvId, setSelectedConvId] = useState(conversations[0]?.id || "");
  const [humanReply, setHumanReply] = useState("");

  const aiStatus = data.aiAssistantStatus;
  const waConnected = Boolean(data.whatsappStatus?.connected);
  const selectedConv = conversations.find((c) => c.id === selectedConvId);

  const runPreviewPrompt = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || previewBusy) return;
    setPreviewInput("");
    setPreviewBusy(true);
    setPreviewLog((p) => [...p, { sender: "patient", text: trimmed }]);

    try {
      const res = await fetch("/api/admin/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "preview_chat",
          messageText: trimmed,
          simulateHumanPause: previewHandoffPaused && !/release|reset/i.test(trimmed),
        }),
      });
      const j = await res.json();
      if (!res.ok) {
        onNotify(j.error || "Preview call failed.", true);
        return;
      }
      if (j.preview?.shouldTriggerHumanHandoff) {
        setPreviewHandoffPaused(true);
      }
      setPreviewLog((p) => [
        ...p,
        {
          sender: "assistant",
          text: j.preview.replyText,
          classification: j.preview.classification,
          provider: j.preview.aiProviderUsed,
        },
      ]);
    } finally {
      setPreviewBusy(false);
    }
  };

  const handleSaveFaq = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "upsert_faq",
        id: editingFaq?.id,
        category: faqCategory,
        question: faqQuestion,
        answer: faqAnswer,
        keywords: faqKeywords
          .split(",")
          .map((k) => k.trim())
          .filter(Boolean),
        isPublished: true,
      }),
    });
    const j = await res.json();
    if (!res.ok) return onNotify(j.error || "Failed to save FAQ.", true);
    onNotify(editingFaq ? "FAQ updated." : "New approved FAQ added.");
    setEditingFaq(null);
    setFaqQuestion("");
    setFaqAnswer("");
    setFaqKeywords("");
    await onRefresh();
  };

  const handleToggleFaq = async (id: string, current: boolean) => {
    const res = await fetch("/api/admin/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle_faq", id, isPublished: !current }),
    });
    if (!res.ok) return onNotify("Failed to update FAQ state.", true);
    await onRefresh();
  };

  const handleDeleteFaq = async (id: string) => {
    const res = await fetch("/api/admin/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete_faq", id }),
    });
    const j = await res.json();
    if (!res.ok) return onNotify(j.error || "Unable to delete FAQ.", true);
    await onRefresh();
  };

  const handleSendHumanReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedConvId || !humanReply.trim()) return;
    const res = await fetch("/api/admin/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "reply_human",
        conversationId: selectedConvId,
        messageText: humanReply.trim(),
      }),
    });
    const j = await res.json();
    if (!res.ok) return onNotify(j.error || "Unable to send reply.", true);
    onNotify(
      j.cloudConnected
        ? "Human agent reply sent via WhatsApp."
        : "Reply logged in Conversation Inbox (WhatsApp Not Connected — Preview Only)."
    );
    setHumanReply("");
    await onRefresh();
  };

  const handleSetHandoff = async (
    conversationId: string,
    handoffStatus: "BOT_ACTIVE" | "HUMAN_HANDOFF" | "RESOLVED"
  ) => {
    const res = await fetch("/api/admin/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "set_handoff_status",
        conversationId,
        handoffStatus,
      }),
    });
    if (!res.ok) return onNotify("Failed to change handoff state.", true);
    onNotify(`Conversation updated to ${handoffStatus}.`);
    await onRefresh();
  };

  const handleResolveUnanswered = async (
    id: string,
    questionSummary: string,
    mode: "ADDED_TO_FAQ" | "DISMISSED"
  ) => {
    await fetch("/api/admin/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "resolve_unanswered",
        id,
        resolutionStatus: mode,
      }),
    });
    if (mode === "ADDED_TO_FAQ") {
      setEditingFaq(null);
      setFaqQuestion(questionSummary);
      setSubTab("kb");
    }
    await onRefresh();
  };

  return (
    <div className="space-y-5">
      {/* Status Banner */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bot className="w-5 h-5 text-teal-600" />
            <span className="text-sm font-extrabold text-navy-900">
              WhatsApp AI Clinic Information Assistant
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <span
              className={`px-2.5 py-1 rounded-full font-bold border ${
                waConnected
                  ? "bg-teal-50 border-teal-200 text-teal-800"
                  : "bg-amber-50 border-amber-300 text-amber-900"
              }`}
            >
              WhatsApp Cloud API: {waConnected ? "Connected" : "Not Connected (Disabled)"}
            </span>
            <span
              className={`px-2.5 py-1 rounded-full font-bold border ${
                aiStatus?.configured
                  ? "bg-teal-50 border-teal-200 text-teal-800"
                  : "bg-slate-100 border-slate-200 text-slate-700"
              }`}
            >
              AI Model: {aiStatus?.configured ? `${aiStatus.provider.toUpperCase()} (${aiStatus.model})` : "Demo FAQ Dataset Only"}
            </span>
          </div>
        </div>

        <div className="rounded-xl bg-amber-50/80 border border-amber-200 p-3 flex items-start gap-2 text-amber-950">
          <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span>
            <strong>Medical Safety Guardrail Enforced:</strong> Answers approved general clinic
            info only. Never diagnoses symptoms, prescribes medicine, or replaces a dentist.
            Emergency inputs immediately instruct urgent care; unknown queries route to{" "}
            <strong>Talk to Reception</strong> and log below.
          </span>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          {[
            { id: "preview", label: "Demo Preview Sandbox" },
            { id: "kb", label: `Approved Knowledge Base (${(data.faqs ?? []).length})` },
            { id: "inbox", label: `Conversation Inbox & Handoff (${conversations.length})` },
            {
              id: "unanswered",
              label: `Unanswered Log (${(data.unansweredQuestions ?? []).filter((u) => u.resolution_status === "OPEN").length})`,
            },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`px-3.5 py-2 rounded-xl font-bold transition-colors cursor-pointer ${
                subTab === t.id
                  ? "bg-navy-900 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. Preview Sandbox */}
      {subTab === "preview" && (
        <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-navy-900">
                Admin Chatbot Preview Sandbox ({waConnected && aiStatus?.configured ? "Live Pipeline" : "Demo Mode — Approved Dataset Only"})
              </h2>
              <p className="text-slate-500">
                Test general clinic FAQs, medical refusals, emergency escalation, personal privacy guards, unknown queries, and human handoff pause behavior.
              </p>
            </div>
            {previewHandoffPaused && (
              <button
                type="button"
                onClick={() => setPreviewHandoffPaused(false)}
                className="px-3 py-1.5 rounded-xl bg-teal-600 text-white font-bold cursor-pointer"
              >
                Release Handoff Pause
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_TEST_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => runPreviewPrompt(prompt)}
                className="px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-semibold text-navy-900 hover:bg-teal-50 hover:border-teal-300 cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>

          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2.5 min-h-[220px] max-h-96 overflow-y-auto">
            {previewLog.length === 0 ? (
              <p className="text-slate-400 text-center py-12">
                Click any test question above or type a message below to test assistant safety and grounding.
              </p>
            ) : (
              previewLog.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex ${m.sender === "patient" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 space-y-1 ${
                      m.sender === "patient"
                        ? "bg-navy-900 text-white"
                        : "bg-white border border-slate-200 text-navy-900"
                    }`}
                  >
                    <p className="leading-relaxed">{m.text}</p>
                    {m.classification && (
                      <p className="text-[10px] font-mono text-teal-700 font-bold">
                        {m.classification} • {m.provider}
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runPreviewPrompt(previewInput);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={previewInput}
              onChange={(e) => setPreviewInput(e.target.value)}
              placeholder="Type a patient test message..."
              className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900"
            />
            <button
              type="submit"
              disabled={previewBusy || !previewInput.trim()}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-navy-900 text-white font-bold hover:bg-teal-700 cursor-pointer"
            >
              <Send className="w-4 h-4 text-teal-300" />
              <span>Test Reply</span>
            </button>
          </form>
        </div>
      )}

      {/* 2. Knowledge Base Manager */}
      {subTab === "kb" && (
        <div className="space-y-4 text-xs">
          <form
            onSubmit={handleSaveFaq}
            className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3"
          >
            <h3 className="text-sm font-extrabold text-navy-900">
              {editingFaq ? "Edit Approved FAQ Entry" : "Add Approved Clinic FAQ"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={faqCategory}
                onChange={(e) => setFaqCategory(e.target.value)}
                placeholder="Category (e.g. Appointments, Policy)"
                className="rounded-xl border border-slate-300 px-3 py-2"
              />
              <input
                type="text"
                value={faqKeywords}
                onChange={(e) => setFaqKeywords(e.target.value)}
                placeholder="Comma-separated keywords (e.g. parking, sunday)"
                className="rounded-xl border border-slate-300 px-3 py-2"
              />
            </div>
            <input
              type="text"
              required
              value={faqQuestion}
              onChange={(e) => setFaqQuestion(e.target.value)}
              placeholder="Approved FAQ question..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2"
            />
            <textarea
              required
              rows={3}
              value={faqAnswer}
              onChange={(e) => setFaqAnswer(e.target.value)}
              placeholder="Factual clinic-approved answer (no medical diagnosis or unverified claims)..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-900 text-white font-bold hover:bg-teal-700 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{editingFaq ? "Update FAQ" : "Save Approved FAQ"}</span>
              </button>
              {editingFaq && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingFaq(null);
                    setFaqQuestion("");
                    setFaqAnswer("");
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-200 font-bold"
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>

          <div className="space-y-2">
            {(data.faqs ?? []).map((faq) => (
              <div
                key={faq.id}
                className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 font-bold text-[10px]">
                      {faq.category}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                        faq.is_published
                          ? "bg-emerald-50 text-emerald-800"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {faq.is_published ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <p className="font-bold text-navy-900 text-sm">{faq.question}</p>
                  <p className="text-slate-600">{faq.answer}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingFaq(faq);
                      setFaqCategory(faq.category);
                      setFaqQuestion(faq.question);
                      setFaqAnswer(faq.answer);
                      setFaqKeywords((faq.keywords ?? []).join(", "));
                    }}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 font-bold cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleFaq(faq.id, faq.is_published)}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 font-bold cursor-pointer"
                  >
                    {faq.is_published ? "Deactivate" : "Activate"}
                  </button>
                  {["owner", "administrator"].includes(data.staff.role) && (
                    <button
                      type="button"
                      onClick={() => handleDeleteFaq(faq.id)}
                      aria-label="Delete FAQ"
                      className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Conversation Inbox & Human Handoff */}
      {subTab === "inbox" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
          <div className="lg:col-span-4 rounded-2xl bg-white border border-slate-200 p-4 space-y-2">
            <h3 className="text-sm font-extrabold text-navy-900">
              WhatsApp Conversations
            </h3>
            {conversations.length === 0 ? (
              <p className="text-slate-500 py-8 text-center">
                No incoming WhatsApp conversations logged yet.
              </p>
            ) : (
              conversations.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedConvId(c.id)}
                  className={`w-full text-left rounded-xl p-3 border transition-colors cursor-pointer ${
                    selectedConvId === c.id
                      ? "bg-teal-50 border-teal-400"
                      : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <div className="flex items-center justify-between font-bold text-navy-900">
                    <span>{c.contact_masked}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] ${
                        c.handoff_status === "HUMAN_HANDOFF"
                          ? "bg-rose-100 text-rose-800"
                          : "bg-white text-slate-700"
                      }`}
                    >
                      {c.handoff_status}
                    </span>
                  </div>
                  <p className="text-slate-600 truncate mt-1">{c.last_message_preview}</p>
                </button>
              ))
            )}
          </div>

          <div className="lg:col-span-8 rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
            {selectedConv ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Headset className="w-4 h-4 text-teal-600" />
                    <span className="font-extrabold text-navy-900 text-sm">
                      {selectedConv.contact_masked}
                    </span>
                    <span className="text-[11px] font-bold text-amber-800">
                      [{selectedConv.handoff_status}]
                    </span>
                  </div>
                  <div className="flex gap-1.5">
                    {selectedConv.handoff_status !== "BOT_ACTIVE" && (
                      <button
                        type="button"
                        onClick={() => handleSetHandoff(selectedConv.id, "BOT_ACTIVE")}
                        className="px-3 py-1 rounded-lg bg-teal-600 text-white font-bold cursor-pointer"
                      >
                        Resume Bot
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleSetHandoff(selectedConv.id, "RESOLVED")}
                      className="px-3 py-1 rounded-lg bg-slate-100 font-bold cursor-pointer"
                    >
                      Mark Resolved
                    </button>
                  </div>
                </div>

                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {(selectedConv.messages ?? []).map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-xl p-3 border ${
                        m.direction === "INBOUND"
                          ? "bg-slate-50 border-slate-200"
                          : "bg-teal-50/70 border-teal-200"
                      }`}
                    >
                      <div className="flex justify-between font-bold text-[10px] text-slate-500">
                        <span>{m.direction}</span>
                        <span>
                          {m.classification} • {m.delivery_status}
                        </span>
                      </div>
                      <p className="text-navy-900 mt-1">{m.message_text}</p>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleSendHumanReply} className="flex gap-2 pt-2">
                  <input
                    type="text"
                    value={humanReply}
                    onChange={(e) => setHumanReply(e.target.value)}
                    placeholder="Send reception agent reply (pauses bot)..."
                    className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-navy-900 text-white font-bold hover:bg-teal-700 cursor-pointer"
                  >
                    Reply as Staff
                  </button>
                </form>
              </>
            ) : (
              <p className="text-slate-500 py-12 text-center">
                Select a conversation to view messages or respond as human staff.
              </p>
            )}
          </div>
        </div>
      )}

      {/* 4. Unanswered Questions Log */}
      {subTab === "unanswered" && (
        <div className="space-y-2.5 text-xs">
          {(data.unansweredQuestions ?? []).length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-slate-500">
              No unanswered patient queries logged.
            </div>
          ) : (
            (data.unansweredQuestions ?? []).map((u) => (
              <div
                key={u.id}
                className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <HelpCircle className="w-4 h-4 text-amber-600" />
                    <span className="font-bold text-navy-900 text-sm">
                      {u.question_summary}
                    </span>
                  </div>
                  <p className="text-slate-500">
                    Status: <strong>{u.resolution_status}</strong> • Logged:{" "}
                    {new Date(u.created_at).toLocaleString()}
                  </p>
                </div>
                {u.resolution_status === "OPEN" && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleResolveUnanswered(u.id, u.question_summary, "ADDED_TO_FAQ")
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-teal-600 text-white font-bold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Create FAQ</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleResolveUnanswered(u.id, u.question_summary, "DISMISSED")
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 font-bold cursor-pointer"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Dismiss</span>
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
