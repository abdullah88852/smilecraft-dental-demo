"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ArrowUp, CalendarCheck } from "lucide-react";
import { FloatingAssistant } from "./FloatingAssistant";
import { AppointmentPopupModal } from "./booking/AppointmentPopupModal";
import { BookAppointmentButton } from "./booking/BookAppointmentButton";

/**
 * Shared floating interaction suite rendered across public routes:
 * - Floating Demo FAQ Assistant (bottom-right)
 * - Smooth Back-to-Top button (bottom-right above assistant after scrolling)
 * - Sticky Mobile Appointment CTA pill (bottom-left on < sm screens after scrolling)
 */
export function SiteFloatingWidgets() {
  const pathname = usePathname();
  const [showScrollControls, setShowScrollControls] = useState(false);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    const onScroll = () => {
      setShowScrollControls(window.scrollY > 380);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (pathname.startsWith("/demo-admin")) {
    return null;
  }

  const isBookingPage = pathname === "/book-appointment";

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: prefersReduced ? "auto" : "smooth",
    });
  };

  return (
    <>
      {/* Global Single-Screen Appointment Request Popup */}
      <AppointmentPopupModal />

      {/* Sticky Mobile Appointment CTA (bottom-left, cleanly clear of bottom-right FAQ helper) */}
      <AnimatePresence>
        {showScrollControls && !isBookingPage && (
          <motion.div
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 14 }}
            transition={{ duration: 0.2 }}
            className="sm:hidden fixed bottom-4 left-3.5 z-30"
          >
            <BookAppointmentButton
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-teal-600 text-white text-xs font-bold shadow-[0_12px_26px_-6px_rgba(13,148,136,0.55)] border border-white/20 hover:bg-teal-700 active:scale-[0.98] transition-all cursor-pointer"
            >
              <CalendarCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Book Appointment</span>
            </BookAppointmentButton>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Back to Top Button */}
      <AnimatePresence>
        {showScrollControls && (
          <motion.button
            type="button"
            onClick={scrollToTop}
            aria-label="Back to top"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.85, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.85, y: 10 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-16 right-3.5 sm:bottom-20 sm:right-5 z-30 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white text-navy-900 border border-slate-200/90 shadow-md hover:border-teal-500 hover:bg-teal-50 flex items-center justify-center cursor-pointer transition-colors"
          >
            <ArrowUp className="w-4 h-4" aria-hidden="true" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Local FAQ Demo Assistant */}
      <FloatingAssistant />
    </>
  );
}
