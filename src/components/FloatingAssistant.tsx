"use client";

import { useState, useEffect, useRef, type FormEvent } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  MessageSquareText,
  X,
  Send,
  Info,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import {
  clinicConfig,
  isAddressConfigured,
  isPhoneConfigured,
} from "@/config/clinicConfig";
import { TREATMENTS } from "@/data/clinicData";
import { useDemoClinic } from "@/context/DemoClinicContext";

interface ChatMessage {
  id: string;
  sender: "assistant" | "user";
  text: string;
  ctaHref?: string;
  ctaLabel?: string;
}

const SUGGESTED_QUESTIONS = [
  "How do I book an appointment?",
  "What are clinic timings?",
  "What treatments are available?",
  "Contact & clinic location?",
  "Can I get dental advice here?",
];

function buildLocalFaqReply(rawInput: string): {
  text: string;
  ctaHref?: string;
  ctaLabel?: string;
} {
  const q = rawInput.toLowerCase();

  // Strictly refuse personal diagnoses / prescriptions
  if (
    /pain|ache|swelling|bleeding|medicine|tablet|antibiotic|diagnos|prescription|infect|cavity|hurt/.test(
      q
    )
  ) {
    return {
      text: "This frontend FAQ assistant cannot diagnose dental symptoms, prescribe medication, or provide personal medical advice. Please consult a qualified licensed dentist in person for evaluation.",
      ctaHref: "/book-appointment",
      ctaLabel: "Open Appointment Booking",
    };
  }

  if (/book|appointment|schedule|slot|reschedul|cancel/.test(q)) {
    return {
      text: "Click any Book Appointment button to open our quick appointment request popup (preferred dentist or any available dentist, full name, +91 mobile number, requested date, and optional email). Reception contacts you to confirm time and dentist; payment is at clinic only.",
      ctaHref: "/book-appointment",
      ctaLabel: "Book Appointment",
    };
  }

  if (/time|hour|open|sunday|timing|when/.test(q)) {
    const hoursText = clinicConfig.contact.hours
      .map((h) => `${h.day}: ${h.time}`)
      .join(" | ");
    return {
      text: `Sample showcase timings: ${hoursText}. Live clinic hours will be confirmed once clinicConfig.ts is populated by an authorized owner.`,
      ctaHref: "/contact",
      ctaLabel: "View Contact & Hours",
    };
  }

  if (/treat|clean|root|canal|brace|aligner|implant|whiten|crown|pediatric|cosmetic/.test(q)) {
    const names = TREATMENTS.map((t) => t.name).join(", ");
    return {
      text: `SmileCraft showcases 10 informational consultation guides: ${names}. Select any treatment page for step-by-step visit previews and general FAQs.`,
      ctaHref: "/treatments",
      ctaLabel: "Explore All Treatments",
    };
  }

  if (/where|locat|address|map|hyderabad|contact|phone|whatsapp|call|email/.test(q)) {
    const phoneReady = isPhoneConfigured();
    const addrReady = isAddressConfigured();
    return {
      text: addrReady && phoneReady
        ? `Clinic Address: ${clinicConfig.contact.addressLine1}, ${clinicConfig.contact.addressLine2}. Phone: ${clinicConfig.contact.phoneDisplay}.`
        : "SmileCraft Dental Studio is prepared for Hyderabad, India. Verified street address, phone, WhatsApp, email, and live Google Maps embeds remain intentionally disabled (pending verification) in this portfolio demo.",
      ctaHref: "/contact",
      ctaLabel: "View Contact & Map Preview",
    };
  }

  return {
    text: "This local FAQ helper can answer general questions about requesting an appointment, 10 featured dental treatment guides, clinic timings, and contact details. For clinical questions, please consult a qualified dentist.",
    ctaHref: "/#faqs",
    ctaLabel: "Browse Searchable FAQs",
  };
}

export function FloatingAssistant() {
  const { openBookingModal } = useDemoClinic();
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "assistant",
      text: "Hello! I am the local Clinic FAQ Demo Assistant. Tap a suggested topic below or ask about booking, demo timings, treatments, or contact placeholders.",
    },
  ]);

  const scrollEndRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping, isOpen]);

  const sendQuestion = (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || isTyping) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: "user",
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInputValue("");
    setIsTyping(true);

    const delay = prefersReduced ? 40 : 280;
    setTimeout(() => {
      const reply = buildLocalFaqReply(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          sender: "assistant",
          text: reply.text,
          ctaHref: reply.ctaHref,
          ctaLabel: reply.ctaLabel,
        },
      ]);
      setIsTyping(false);
    }, delay);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendQuestion(inputValue);
  };

  return (
    <div className="fixed bottom-4 right-3.5 sm:bottom-5 sm:right-5 z-40">
      <AnimatePresence>
        {isOpen && (
          <motion.section
            id="clinic-faq-assistant-dialog"
            role="dialog"
            aria-label="Clinic FAQ Demo Assistant"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.22 }}
            className="mb-3 w-[calc(100vw-1.75rem)] max-w-[360px] rounded-2xl sm:rounded-3xl bg-white border border-slate-200/95 shadow-[0_28px_65px_-20px_rgba(11,31,58,0.35)] overflow-hidden flex flex-col max-h-[76vh]"
          >
            {/* Header */}
            <div className="bg-navy-900 text-white px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-teal-500/20 border border-teal-400/35 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-teal-300" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-extrabold truncate">
                    Studio FAQ Assistant
                  </p>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-teal-300">
                    Local Demo Dataset • No AI API
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close FAQ assistant"
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Medical Disclaimer */}
            <div className="bg-amber-50 border-b border-amber-200 px-3.5 py-2 flex items-start gap-2 text-[11px] text-amber-950 leading-snug">
              <Info className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                General studio demo info only — never medical advice. Discuss
                dental concerns with a qualified dentist.
              </span>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3 min-h-[200px] max-h-[280px] bg-slate-50/70">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.sender === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm ${
                      msg.sender === "user"
                        ? "bg-navy-900 text-white rounded-br-sm"
                        : "bg-white border border-slate-200/80 text-slate-700 rounded-bl-sm"
                    }`}
                  >
                    <p>{msg.text}</p>
                    {msg.ctaHref && msg.ctaLabel && (
                      msg.ctaHref === "/book-appointment" ? (
                        <button
                          type="button"
                          onClick={() => {
                            setIsOpen(false);
                            openBookingModal();
                          }}
                          className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 hover:text-navy-900 underline cursor-pointer"
                        >
                          <span>{msg.ctaLabel}</span>
                          <ArrowRight className="w-3 h-3" aria-hidden="true" />
                        </button>
                      ) : (
                        <Link
                          href={msg.ctaHref}
                          onClick={() => setIsOpen(false)}
                          className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 hover:text-navy-900 underline"
                        >
                          <span>{msg.ctaLabel}</span>
                          <ArrowRight className="w-3 h-3" aria-hidden="true" />
                        </Link>
                      )
                    )}
                  </div>
                </div>
              ))}

              {isTyping && (
                <div className="flex items-start">
                  <div className="rounded-2xl rounded-bl-sm bg-white border border-slate-200 px-3.5 py-2.5 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-teal-600 animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-teal-600 animate-bounce [animation-delay:120ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-teal-600 animate-bounce [animation-delay:240ms]" />
                  </div>
                </div>
              )}
              <div ref={scrollEndRef} />
            </div>

            {/* Suggested Question Chips */}
            <div className="px-3.5 py-2 border-t border-slate-100 bg-white flex flex-wrap gap-1.5">
              {SUGGESTED_QUESTIONS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => sendQuestion(chip)}
                  disabled={isTyping}
                  className="px-2.5 py-1 rounded-full bg-teal-50 border border-teal-200/70 text-[11px] font-semibold text-teal-800 hover:bg-teal-100 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Input Form */}
            <form
              onSubmit={handleSubmit}
              className="p-2.5 border-t border-slate-200 bg-white flex items-center gap-2"
            >
              <input
                type="text"
                aria-label="Ask a studio FAQ question"
                placeholder="Ask about booking, timings, or treatments..."
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                className="flex-1 min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-navy-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-600 focus:bg-white"
              />
              <button
                type="submit"
                disabled={!inputValue.trim() || isTyping}
                aria-label="Send FAQ question"
                className="w-9 h-9 rounded-xl bg-navy-900 text-white hover:bg-teal-700 disabled:opacity-45 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Trigger Pill */}
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        aria-controls="clinic-faq-assistant-dialog"
        aria-label={isOpen ? "Close Clinic FAQ Assistant" : "Open Clinic FAQ Assistant"}
        className="inline-flex items-center gap-2 px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-full bg-navy-900 text-white text-xs sm:text-sm font-bold shadow-[0_14px_30px_-8px_rgba(11,31,58,0.55)] border border-white/15 hover:bg-teal-700 hover:-translate-y-0.5 active:scale-[0.98] transition-all cursor-pointer ml-auto"
      >
        {isOpen ? (
          <>
            <X className="w-4 h-4 text-teal-300" aria-hidden="true" />
            <span>Close Helper</span>
          </>
        ) : (
          <>
            <MessageSquareText
              className="w-4 h-4 text-teal-300"
              aria-hidden="true"
            />
            <span>FAQ Assistant</span>
          </>
        )}
      </button>
    </div>
  );
}
