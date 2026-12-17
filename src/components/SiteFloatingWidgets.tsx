"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ArrowUp, CalendarCheck, MessageCircle, Phone, X } from "lucide-react";
import {
  buildWhatsAppChatUrl,
  clinicConfig,
  isPhoneConfigured,
  isWhatsAppConfigured,
} from "@/config/clinicConfig";
import { FloatingAssistant } from "./FloatingAssistant";
import { AppointmentPopupModal } from "./booking/AppointmentPopupModal";
import { BookAppointmentButton } from "./booking/BookAppointmentButton";

/**
 * Shared interaction suite rendered across public routes:
 * - 3-step Appointment Request Popup
 * - Sticky bottom bar on mobile: Call, WhatsApp, Book (44px+ targets)
 * - Desktop FAQ Assistant + Back to Top
 */
export function SiteFloatingWidgets() {
  const pathname = usePathname();
  const [showScrollControls, setShowScrollControls] = useState(false);
  const [demoContactHint, setDemoContactHint] = useState<string | null>(null);
  const prefersReduced = useReducedMotion();

  const phoneReady = isPhoneConfigured();
  const whatsappReady = isWhatsAppConfigured();
  const whatsappUrl = buildWhatsAppChatUrl(
    "Hello SmileCraft Dental Studio, I would like to inquire about booking a dental visit."
  );

  useEffect(() => {
    const onScroll = () => {
      setShowScrollControls(window.scrollY > 460);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const safePath = pathname ?? "";
  if (
    safePath.startsWith("/admin") ||
    safePath.startsWith("/demo-admin") ||
    safePath.startsWith("/verify-appointment")
  ) {
    return null;
  }

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: prefersReduced ? "auto" : "smooth",
    });
  };

  return (
    <>
      <AppointmentPopupModal />

      {/* Desktop Back to Top Button (above FAQ helper) */}
      <AnimatePresence>
        {showScrollControls && (
          <motion.button
            type="button"
            onClick={scrollToTop}
            aria-label="Back to top"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
            transition={{ duration: 0.18 }}
            className="hidden md:flex fixed bottom-[4.75rem] right-5 z-30 w-11 h-11 rounded-full bg-white text-navy-900 border border-slate-200 shadow-sm hover:border-teal-700 hover:bg-mint-50 items-center justify-center cursor-pointer transition-colors"
          >
            <ArrowUp className="w-4 h-4" aria-hidden="true" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Desktop FAQ Helper (on mobile, lives cleanly inside full-screen Navbar menu) */}
      <FloatingAssistant />

      {/* Demo Contact Action Popover on Mobile */}
      <AnimatePresence>
        {demoContactHint && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="md:hidden fixed bottom-[4.5rem] inset-x-3 z-40 rounded-xl bg-navy-900 text-white p-3.5 shadow-lg flex items-start justify-between gap-3 text-sm"
            role="status"
          >
            <div className="space-y-1">
              <p>{demoContactHint}</p>
              <Link
                href="/contact"
                onClick={() => setDemoContactHint(null)}
                className="inline-block font-semibold text-marigold-400 underline"
              >
                View contact &amp; hours →
              </Link>
            </div>
            <button
              type="button"
              onClick={() => setDemoContactHint(null)}
              aria-label="Dismiss demo notice"
              className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sticky Bottom Bar on Mobile: Call, WhatsApp, Book */}
      <div
        role="region"
        aria-label="Quick clinic actions"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-3 py-2 shadow-[0_-4px_20px_-6px_rgba(11,31,58,0.12)]"
      >
        <div className="grid grid-cols-3 gap-2 max-w-md mx-auto">
          {phoneReady ? (
            <a
              href={`tel:${clinicConfig.contact.phoneE164}`}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-navy-900 text-sm font-semibold hover:bg-mint-50"
            >
              <Phone className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
              <span>Call</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() =>
                setDemoContactHint(
                  "Demo mode: clinic phone call activates once a verified number is added."
                )
              }
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-navy-900 text-sm font-semibold hover:bg-mint-50 cursor-pointer"
            >
              <Phone className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
              <span>Call (Demo)</span>
            </button>
          )}

          {whatsappReady && whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-mint-100 border border-teal-200 text-navy-900 text-sm font-semibold hover:bg-teal-100"
            >
              <MessageCircle className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
              <span>WhatsApp</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() =>
                setDemoContactHint(
                  "Demo mode: WhatsApp chat activates once a verified clinic number is added."
                )
              }
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-mint-100 border border-teal-200 text-navy-900 text-sm font-semibold hover:bg-teal-100 cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
              <span>WhatsApp</span>
            </button>
          )}

          <BookAppointmentButton className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-navy-900 cursor-pointer">
            <CalendarCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Book</span>
          </BookAppointmentButton>
        </div>
      </div>
    </>
  );
}
