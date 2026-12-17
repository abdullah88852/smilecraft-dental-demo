"use client";

import { ArrowRight } from "lucide-react";
import { BookAppointmentButton } from "./booking/BookAppointmentButton";

interface AppointmentSectionProps {
  selectedTreatmentId?: string;
  onChangeTreatment?: (id: string) => void;
  selectedDentistId?: string;
  onChangeDentist?: (id: string) => void;
}

export function AppointmentSection({
  selectedDentistId = "any",
  selectedTreatmentId,
}: AppointmentSectionProps) {
  return (
    <section
      id="appointments"
      aria-labelledby="appointments-heading"
      className="py-8 sm:py-12 bg-mint-100 border-b border-teal-200/70"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2
            id="appointments-heading"
            className="text-xl sm:text-2xl font-bold text-navy-900"
          >
            Ready to book your dental visit?
          </h2>
          <p className="text-base text-navy-800">
            Pick a date and time slot in under a minute — pay at clinic only.
          </p>
        </div>

        <BookAppointmentButton
          preferredDentistId={selectedDentistId}
          preferredTreatmentId={selectedTreatmentId}
          className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-teal-700 text-white text-base font-semibold hover:bg-navy-900 transition-colors shrink-0 cursor-pointer"
        >
          <span>Book appointment</span>
          <ArrowRight className="w-5 h-5" aria-hidden="true" />
        </BookAppointmentButton>
      </div>
    </section>
  );
}
