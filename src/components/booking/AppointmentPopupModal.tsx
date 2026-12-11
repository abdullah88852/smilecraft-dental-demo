"use client";

import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CalendarCheck, X } from "lucide-react";
import { useDemoClinic } from "@/context/DemoClinicContext";
import { AppointmentBookingFlow } from "./AppointmentBookingFlow";

export function AppointmentPopupModal() {
  const {
    isBookingModalOpen,
    preferredDentistPreset,
    closeBookingModal,
  } = useDemoClinic();

  useEffect(() => {
    if (!isBookingModalOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeBookingModal();
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isBookingModalOpen, closeBookingModal]);

  return (
    <AnimatePresence>
      {isBookingModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[120] bg-navy-950/65 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
          onClick={closeBookingModal}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="appointment-popup-title"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            onClick={(e) => e.stopPropagation()}
            className="w-full h-[100dvh] sm:h-auto sm:max-h-[92vh] sm:max-w-2xl lg:max-w-3xl bg-white sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-slate-200/80"
          >
            {/* Modal Header */}
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-navy-900 text-white flex items-center justify-between gap-3 shrink-0 border-b border-white/10">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-teal-500/20 border border-teal-400/35 flex items-center justify-center shrink-0">
                  <CalendarCheck
                    className="w-4 h-4 text-teal-300"
                    aria-hidden="true"
                  />
                </div>
                <div className="min-w-0">
                  <h2
                    id="appointment-popup-title"
                    className="text-sm sm:text-base font-extrabold tracking-tight truncate"
                  >
                    Book Appointment — SmileCraft Dental Studio
                  </h2>
                  <p className="text-[11px] text-teal-200 truncate">
                    Single-screen appointment request • Hyderabad Clinic
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeBookingModal}
                aria-label="Close appointment popup"
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Modal Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <AppointmentBookingFlow
                initialDentistId={preferredDentistPreset}
                onCloseModal={closeBookingModal}
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
