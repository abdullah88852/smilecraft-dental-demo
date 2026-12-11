"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, CalendarCheck, CheckCircle2, ShieldCheck } from "lucide-react";
import { DENTISTS } from "@/data/clinicData";
import { BookAppointmentButton } from "./booking/BookAppointmentButton";

interface AppointmentSectionProps {
  selectedTreatmentId?: string;
  onChangeTreatment?: (id: string) => void;
  selectedDentistId: string;
  onChangeDentist: (id: string) => void;
}

export function AppointmentSection({
  selectedDentistId,
  onChangeDentist,
}: AppointmentSectionProps) {
  const prefersReduced = useReducedMotion();

  return (
    <section
      id="appointments"
      aria-labelledby="appointments-heading"
      className="py-12 sm:py-16 lg:py-20 bg-gradient-to-b from-white via-slate-50/80 to-white overflow-x-clip"
    >
      <div className="max-w-5xl mx-auto px-3.5 sm:px-6 lg:px-8">
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.4 }}
          className="rounded-3xl bg-navy-900 text-white p-6 sm:p-10 shadow-[0_28px_60px_-24px_rgba(11,31,58,0.4)] border border-white/10 space-y-6"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/20 border border-teal-400/35 text-teal-200 text-xs font-bold uppercase tracking-wider">
                <CalendarCheck className="w-3.5 h-3.5" aria-hidden="true" />
                Quick Appointment Request
              </span>
              <h2
                id="appointments-heading"
                className="text-2xl sm:text-4xl font-extrabold tracking-tight"
              >
                Ready to Plan Your{" "}
                <span className="font-serif italic font-normal text-teal-300">
                  Smile Visit?
                </span>
              </h2>
              <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                Select your preferred clinician or leave it open for any
                available dentist, pick a requested date, and submit your visit
                request in one streamlined popup.
              </p>
            </div>

            <BookAppointmentButton
              preferredDentistId={selectedDentistId}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-teal-500 text-navy-950 font-bold text-sm sm:text-base shadow-[0_12px_26px_-8px_rgba(20,184,166,0.55)] hover:bg-teal-400 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Book Appointment</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </BookAppointmentButton>
          </div>

          <div className="pt-2 border-t border-white/15">
            <label
              htmlFor="home-cta-dentist"
              className="block text-[11px] font-bold uppercase tracking-wider text-teal-200 mb-1.5"
            >
              Preferred Clinician (Optional)
            </label>
            <select
              id="home-cta-dentist"
              value={selectedDentistId}
              onChange={(e) => onChangeDentist(e.target.value)}
              className="w-full sm:max-w-md rounded-xl bg-navy-950/90 border border-white/20 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-white focus:border-teal-400 focus:outline-none"
            >
              <option value="any">Any Available Dentist</option>
              {DENTISTS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.focusArea})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" aria-hidden="true" />
              Single-screen request • No online pre-payment required
            </span>
            <span className="inline-flex items-center gap-1.5 text-teal-200">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-300" aria-hidden="true" />
              Payment at Clinic – No online payment required
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
