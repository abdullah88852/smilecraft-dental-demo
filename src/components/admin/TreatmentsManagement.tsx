"use client";

import { Clock, Stethoscope } from "lucide-react";
import type { AdminAppointment, AdminTreatment } from "@/data/adminMockData";

interface TreatmentsManagementProps {
  treatments: AdminTreatment[];
  appointments: AdminAppointment[];
  onToggleActive: (id: string) => void;
}

export function TreatmentsManagement({
  treatments,
  appointments,
  onToggleActive,
}: TreatmentsManagementProps) {
  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
          Service Catalog • DEMO DATA
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
          Dental{" "}
          <span className="font-serif italic font-normal text-teal-600">
            Treatments
          </span>
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Toggle demo active visibility or inspect mock booking volume per
          treatment.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4">
        {treatments.map((treatment) => {
          const bookingCount = appointments.filter(
            (a) =>
              a.treatmentId === treatment.id ||
              a.treatmentName === treatment.name
          ).length;

          return (
            <div
              key={treatment.id}
              className={`rounded-2xl sm:rounded-3xl bg-white border p-3.5 sm:p-5 shadow-sm flex flex-col justify-between gap-3 sm:gap-4 transition-opacity ${
                treatment.activeInDemo
                  ? "border-slate-200/90"
                  : "border-slate-200/60 opacity-65"
              }`}
            >
              <div className="space-y-2.5 sm:space-y-3">
                <div className="flex items-center justify-between gap-1.5 min-w-0">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center shrink-0">
                    <Stethoscope
                      className="w-4 h-4 sm:w-5 sm:h-5 text-teal-700"
                      aria-hidden="true"
                    />
                  </div>
                  <span className="text-[10px] sm:text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 truncate max-w-[85px] sm:max-w-none">
                    {treatment.category}
                  </span>
                </div>

                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-navy-900 leading-snug">
                    {treatment.name}
                  </h2>
                  <p className="text-[11px] sm:text-xs text-slate-500 mt-1 inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-teal-600 shrink-0" />
                    <span className="truncate">{treatment.duration}</span>
                  </p>
                </div>
              </div>

              <div className="pt-2.5 sm:pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-[11px] sm:text-xs font-bold text-navy-900">
                  {bookingCount} demo {bookingCount === 1 ? "booking" : "bookings"}
                </span>

                <button
                  type="button"
                  onClick={() => onToggleActive(treatment.id)}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold border transition-colors cursor-pointer ${
                    treatment.activeInDemo
                      ? "bg-teal-50 text-teal-800 border-teal-200 hover:bg-teal-100"
                      : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200"
                  }`}
                >
                  {treatment.activeInDemo ? "Active (Demo)" : "Paused (Demo)"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
