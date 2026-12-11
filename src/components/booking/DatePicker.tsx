"use client";

import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";
import {
  formatDateHuman,
  getCalendarDaysForMonth,
  type CalendarDayCell,
} from "@/lib/availability";

const WEEKDAY_HEADERS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface DatePickerProps {
  dentistId: string | null;
  selectedDateIso: string | null;
  disabledDatesIso?: string[];
  hasError?: boolean;
  onSelectDate: (dateIso: string) => void;
}

export function DatePicker({
  dentistId,
  selectedDateIso,
  disabledDatesIso = [],
  hasError = false,
  onSelectDate,
}: DatePickerProps) {
  const [now, setNow] = useState<Date | null>(null);
  const [viewYear, setViewYear] = useState<number>(2026);
  const [viewMonth, setViewMonth] = useState<number>(11);

  useEffect(() => {
    const current = new Date();
    setNow(current);
    setViewYear(current.getFullYear());
    setViewMonth(current.getMonth());
  }, []);

  if (!now) {
    return (
      <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 animate-pulse h-64" />
    );
  }

  const effectiveDentistId = dentistId === "any" ? null : dentistId;
  const baseMonthIndex = now.getFullYear() * 12 + now.getMonth();
  const currentViewIndex = viewYear * 12 + viewMonth;
  const canGoPrev = currentViewIndex > baseMonthIndex;
  const canGoNext = currentViewIndex < baseMonthIndex + 2;

  const handlePrevMonth = () => {
    if (!canGoPrev) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (!canGoNext) return;
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const days: CalendarDayCell[] = getCalendarDaysForMonth(
    viewYear,
    viewMonth,
    effectiveDentistId,
    now
  );

  const monthTitle = new Date(viewYear, viewMonth, 1).toLocaleDateString(
    "en-IN",
    { month: "long", year: "numeric" }
  );

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block text-xs font-bold uppercase tracking-wider text-navy-900">
          Appointment Date <span className="text-rose-600">*</span>
        </label>
        <span className="text-xs font-semibold text-teal-700">
          {selectedDateIso
            ? `Selected: ${formatDateHuman(selectedDateIso)}`
            : "Mon – Sat open (Sundays closed)"}
        </span>
      </div>

      <div
        className={`rounded-2xl border p-3 sm:p-3.5 space-y-2.5 ${
          hasError
            ? "bg-rose-50/40 border-rose-300 ring-2 ring-rose-500/15"
            : "bg-slate-50/70 border-slate-200/90"
        }`}
      >
        {/* Month Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-teal-50 border border-teal-100 flex items-center justify-center">
              <CalendarDays
                className="w-3.5 h-3.5 text-teal-700"
                aria-hidden="true"
              />
            </div>
            <h3 className="text-sm font-extrabold text-navy-900">
              {monthTitle}
            </h3>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePrevMonth}
              disabled={!canGoPrev}
              aria-label="Previous month"
              className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-colors ${
                canGoPrev
                  ? "border-slate-200 bg-white text-navy-900 hover:bg-teal-50 hover:border-teal-400 cursor-pointer"
                  : "border-slate-100 text-slate-300 cursor-not-allowed"
              }`}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              disabled={!canGoNext}
              aria-label="Next month"
              className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-colors ${
                canGoNext
                  ? "border-slate-200 bg-white text-navy-900 hover:bg-teal-50 hover:border-teal-400 cursor-pointer"
                  : "border-slate-100 text-slate-300 cursor-not-allowed"
              }`}
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Weekday Labels */}
        <div className="grid grid-cols-7 gap-1 text-center">
          {WEEKDAY_HEADERS.map((wd) => (
            <div
              key={wd}
              className="py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-500"
            >
              {wd}
            </div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div
          role="grid"
          aria-label={`Available clinic dates for ${monthTitle}`}
          className="grid grid-cols-7 gap-1"
        >
          {days.map((cell) => {
            if (!cell.isCurrentMonth) {
              return (
                <div
                  key={cell.dateIso}
                  aria-hidden="true"
                  className="h-8 rounded-lg flex items-center justify-center text-[11px] text-slate-300"
                >
                  {cell.dayNumber}
                </div>
              );
            }

            const isHoliday = disabledDatesIso.includes(cell.dateIso);
            const isAvailable = cell.isAvailable && !isHoliday;
            const unavailableReason = isHoliday
              ? "Clinic holiday / unavailable"
              : cell.unavailableReason;
            const isSelected = selectedDateIso === cell.dateIso;

            return (
              <button
                key={cell.dateIso}
                type="button"
                disabled={!isAvailable}
                onClick={() => onSelectDate(cell.dateIso)}
                title={unavailableReason}
                aria-label={`${cell.dateIso}${
                  isAvailable
                    ? " (Available)"
                    : ` (${unavailableReason || "Unavailable"})`
                }`}
                aria-pressed={isSelected}
                className={`relative h-8 rounded-lg text-xs font-bold transition-all flex flex-col items-center justify-center ${
                  !isAvailable
                    ? "bg-white/60 text-slate-300 border border-slate-100 cursor-not-allowed line-through"
                    : isSelected
                    ? "bg-navy-900 text-white border-2 border-navy-900 shadow-sm cursor-pointer"
                    : "bg-white text-navy-900 border border-slate-200 hover:border-teal-500 hover:bg-teal-50/70 cursor-pointer"
                }`}
              >
                <span>{cell.dayNumber}</span>
                {cell.isToday && (
                  <span
                    className={`w-1 h-1 rounded-full ${
                      isSelected ? "bg-teal-300" : "bg-teal-600"
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-white border border-slate-300" />
            Available
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-navy-900" />
            Selected Date
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-slate-100 border border-slate-200" />
            Past / Clinic Closed / Dentist Off
          </span>
        </div>
      </div>
    </div>
  );
}
