"use client";

import { useState, useEffect, useRef, type FormEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
  "How do I book?",
  "Clinic hours?",
  "Treatments?",
  "Clinic location?",
];

function buildLocalFaqReply(rawInput: string): {
  text: string;
  ctaHref?: string;
  ctaLabel?: string;
} {
  const q = rawInput.toLowerCase();

  if (
    /pain|ache|swelling|bleeding|medicine|tablet|antibiotic|diagnos|prescription|infect|cavity|hurt/.test(
      q
    )
  ) {
    return {
      text: "This FAQ helper cannot diagnose symptoms or suggest medicines. Please book a visit so a qualified dentist can examine your teeth safely.",
      ctaHref: "/book-appointment",
      ctaLabel: "Book appointment",
    };
  }

  if (/book|appointment|schedule|slot|reschedul|cancel/.test(q)) {
    return {
      text: "Choose any Book appointment button to pick a preferred dentist, date, and open time slot in 3 quick steps. WhatsApp updates are optional, and payment is made at the clinic.",
      ctaHref: "/book-appointment",
      ctaLabel: "Book appointment",
    };
  }

  if (/time|hour|open|sunday|timing|when/.test(q)) {
    const hoursText = clinicConfig.contact.hours
      .map((h) => `${h.day}: ${h.time}`)
      .join(" · ");
    return {
      text: `Sample clinic hours (IST): ${hoursText}.`,
      ctaHref: "/contact",
      ctaLabel: "See location & hours",
    };
  }

  if (/treat|clean|root|canal|brace|aligner|implant|whiten|crown|pediatric|cosmetic/.test(q)) {
    const names = TREATMENTS.slice(0, 5)
      .map((t) => t.name)
      .join(", ");
    return {
      text: `SmileCraft showcases 10 treatment guides including ${names}. Open any guide to view visit steps, duration, and sample price ranges.`,
      ctaHref: "/treatments",
      ctaLabel: "View all treatments",
    };
  }

  if (/where|locat|address|map|hyderabad|contact|phone|whatsapp|call|email/.test(q)) {
    const phoneReady = isPhoneConfigured();
    const addrReady = isAddressConfigured();
    return {
      text:
        addrReady && phoneReady
          ? `Clinic address: ${clinicConfig.contact.addressLine1}, ${clinicConfig.contact.addressLine2}. Phone: ${clinicConfig.contact.phoneDisplay}.`
          : "SmileCraft Dental Studio is prepared for Hyderabad, India. Verified clinic contact numbers and street address are marked as demo placeholders.",
      ctaHref: "/contact",
      ctaLabel: "View contact details",
    };
  }

  return {
    text: "Ask me about 3-step appointment requests, sample clinic hours, treatment guides, or demo contact details.",
    ctaHref: "/#faqs",
    ctaLabel: "View FAQs",
  };
}

/**
 * Reusable interactive FAQ chat body embedded inside desktop FloatingAssistant
 * and inside the mobile full-screen menu drawer.
 */
export function FaqAssistantPanel({
  onCloseParent,
  compact = false,
}: {
  onCloseParent?: () => void;
  compact?: boolean;
}) {
  const { openBookingModal } = useDemoClinic();
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "assistant",
      text: "Hello. Ask a general question about booking steps, hours, or treatment guides.",
    },
  ]);

  const scrollEndRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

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

    const delay = prefersReduced ? 30 : 220;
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
    <div className="flex flex-col bg-white overflow-hidden">
      {/* Medical Disclaimer */}
      <div className="bg-mint-50 border-b border-teal-200/70 px-3.5 py-2 flex items-start gap-2 text-xs text-navy-900 leading-snug">
        <Info className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          General studio FAQ info only — never diagnosis or prescriptions.
        </span>
      </div>

      {/* Messages */}
      <div
        className={`overflow-y-auto p-3.5 space-y-2.5 bg-slate-50/60 ${
          compact ? "max-h-[210px]" : "min-h-[190px] max-h-[260px]"
        }`}
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${
              msg.sender === "user" ? "items-end" : "items-start"
            }`}
          >
            <div
              className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                msg.sender === "user"
                  ? "bg-navy-900 text-white"
                  : "bg-white border border-slate-200 text-navy-900"
              }`}
            >
              <p>{msg.text}</p>
              {msg.ctaHref && msg.ctaLabel && (
                msg.ctaHref === "/book-appointment" ? (
                  <button
                    type="button"
                    onClick={() => {
                      onCloseParent?.();
                      openBookingModal();
                    }}
                    className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-navy-900 underline cursor-pointer"
                  >
                    <span>{msg.ctaLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                ) : (
                  <Link
                    href={msg.ctaHref}
                    onClick={() => onCloseParent?.()}
                    className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-navy-900 underline"
                  >
                    <span>{msg.ctaLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                )
              )}
            </div>
          </div>
        ))}

        {isTyping && (
          <div className="flex items-start">
            <div className="rounded-xl bg-white border border-slate-200 px-3 py-2 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-700 animate-bounce" />
              <span className="w-1.5 h-1.5 rounded-full bg-teal-700 animate-bounce [animation-delay:120ms]" />
              <span className="w-1.5 h-1.5 rounded-full bg-teal-700 animate-bounce [animation-delay:240ms]" />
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
            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-mint-100 border border-teal-200/70 text-xs font-medium text-navy-900 hover:bg-teal-100 transition-colors cursor-pointer disabled:opacity-50"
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
          placeholder="Ask about booking or hours..."
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          className="flex-1 min-w-0 min-h-[44px] rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-base text-navy-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-700 focus:bg-white"
        />
        <button
          type="submit"
          disabled={!inputValue.trim() || isTyping}
          aria-label="Send FAQ question"
          className="w-11 h-11 rounded-xl bg-navy-900 text-white hover:bg-teal-700 disabled:opacity-45 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}

/**
 * Floating FAQ helper rendered on desktop (`md:block`). On mobile, moved inside
 * the full-screen menu drawer so bottom sticky bar remains unobstructed.
 */
export function FloatingAssistant() {
  const pathname = usePathname() ?? "";
  const [isOpen, setIsOpen] = useState(false);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  if (pathname.startsWith("/admin") || pathname.startsWith("/demo-admin")) {
    return null;
  }

  return (
    <div className="hidden md:block fixed bottom-5 right-5 z-40">
      <AnimatePresence>
        {isOpen && (
          <motion.section
            id="clinic-faq-assistant-dialog"
            role="dialog"
            aria-label="Clinic FAQ Demo Assistant"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="mb-3 w-[360px] rounded-2xl bg-white border border-slate-200 shadow-lg overflow-hidden flex flex-col max-h-[76vh]"
          >
            <div className="bg-navy-900 text-white px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-teal-700/40 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-marigold-400" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">FAQ Assistant</p>
                  <p className="text-xs text-slate-300">Demo helper</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close FAQ assistant"
                className="w-10 h-10 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <FaqAssistantPanel onCloseParent={() => setIsOpen(false)} />
          </motion.section>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        aria-controls="clinic-faq-assistant-dialog"
        aria-label={isOpen ? "Close Clinic FAQ Assistant" : "Open Clinic FAQ Assistant"}
        className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-full bg-navy-900 text-white text-sm font-semibold shadow-sm border border-white/15 hover:bg-teal-700 transition-colors cursor-pointer ml-auto"
      >
        {isOpen ? (
          <>
            <X className="w-4 h-4" aria-hidden="true" />
            <span>Close</span>
          </>
        ) : (
          <>
            <MessageSquareText className="w-4 h-4 text-marigold-400" aria-hidden="true" />
            <span>FAQ helper</span>
          </>
        )}
      </button>
    </div>
  );
}
