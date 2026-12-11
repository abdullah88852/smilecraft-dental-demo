"use client";

import Image from "next/image";
import { CheckCircle2, Sparkles } from "lucide-react";
import {
  ANY_DENTIST_OPTION,
  type BookingDentist,
} from "@/data/bookingMockData";

interface DentistSelectorProps {
  dentists: BookingDentist[];
  selectedDentistId: string | null;
  hasError?: boolean;
  onSelect: (dentistId: string) => void;
}

export function DentistSelector({
  dentists,
  selectedDentistId,
  hasError = false,
  onSelect,
}: DentistSelectorProps) {
  const anySelected = selectedDentistId === ANY_DENTIST_OPTION.id;

  return (
    <div
      className={`space-y-2.5 ${
        hasError
          ? "rounded-2xl p-3 bg-rose-50/50 border border-rose-300"
          : ""
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <label className="block text-xs font-bold uppercase tracking-wider text-navy-900 whitespace-nowrap shrink-0">
          Preferred Dentist <span className="text-rose-600">*</span>
        </label>
        <span className="text-[11px] font-medium text-slate-500">
          Choose a specialist or first available
        </span>
      </div>

      {/* Responsive grid: 2 columns on mobile, 4 columns on sm+ desktop */}
      <div
        role="radiogroup"
        aria-label="Preferred dentist"
        className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5"
      >
        {/* Any Available Dentist Card */}
        <button
          type="button"
          role="radio"
          aria-checked={anySelected}
          onClick={() => onSelect(ANY_DENTIST_OPTION.id)}
          className={`text-left rounded-2xl border-2 p-2.5 flex flex-col justify-between gap-2 transition-all cursor-pointer ${
            anySelected
              ? "border-teal-600 bg-teal-50/60 shadow-sm ring-2 ring-teal-500/20"
              : "border-slate-200 bg-slate-50/70 hover:border-teal-400"
          }`}
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-1">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                  anySelected
                    ? "bg-teal-600 text-white"
                    : "bg-navy-900 text-teal-300"
                }`}
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
              </div>
              {anySelected && (
                <CheckCircle2
                  className="w-4 h-4 text-teal-600 shrink-0"
                  aria-hidden="true"
                />
              )}
            </div>
            <p className="text-xs font-extrabold text-navy-900 leading-snug">
              {ANY_DENTIST_OPTION.name}
            </p>
            <p className="text-[10px] font-semibold text-teal-700 leading-snug">
              {ANY_DENTIST_OPTION.specialisation}
            </p>
          </div>
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-md text-center ${
              anySelected
                ? "bg-teal-600 text-white"
                : "bg-white border border-slate-200 text-slate-700"
            }`}
          >
            {anySelected ? "Selected" : "Choose"}
          </span>
        </button>

        {/* Individual Dentist Cards */}
        {dentists.map((dentist) => {
          const isSelected = selectedDentistId === dentist.id;
          return (
            <button
              key={dentist.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelect(dentist.id)}
              className={`text-left rounded-2xl border-2 overflow-hidden flex flex-col justify-between transition-all cursor-pointer bg-white ${
                isSelected
                  ? "border-teal-600 bg-teal-50/40 shadow-sm ring-2 ring-teal-500/20"
                  : "border-slate-200 hover:border-teal-400"
              }`}
            >
              <div>
                <div className="relative w-full aspect-[4/2.8] bg-slate-100 overflow-hidden">
                  <Image
                    src={dentist.image}
                    alt={dentist.imageAlt}
                    fill
                    sizes="(max-width: 640px) 44vw, 170px"
                    className="object-cover object-top"
                  />
                  {isSelected && (
                    <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-teal-600 text-white flex items-center justify-center shadow">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div className="p-2 space-y-0.5">
                  <p className="text-xs font-extrabold text-navy-900 leading-tight line-clamp-1">
                    {dentist.name}
                  </p>
                  <p className="text-[10px] font-semibold text-teal-700 leading-snug line-clamp-2">
                    {dentist.specialisation}
                  </p>
                </div>
              </div>

              <div className="px-2 pb-2">
                <span
                  className={`block text-[10px] font-bold px-2 py-0.5 rounded-md text-center ${
                    isSelected
                      ? "bg-teal-600 text-white"
                      : "bg-slate-100 text-navy-900"
                  }`}
                >
                  {isSelected ? "Selected" : "Choose"}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
