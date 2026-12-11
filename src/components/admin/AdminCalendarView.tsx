"use client";

import { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight, CalendarDays, Clock } from "lucide-react";
import type {
  AdminAppointment,
  AdminAppointmentStatus,
  AdminDentist,
} from "@/data/adminMockData";
import { formatDateHuman, parseDateIso, toLocalDateIso } from "@/lib/availability";
import { AppointmentStatusBadge } from "./StatusBadge";

type CalendarMode = "month" | "week" | "day";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function statusChipStyle(status: AdminAppointmentStatus): string {
  switch (status) {
    case "Confirmed":
      return "bg-teal-50 text-teal-900 border-teal-200 hover:bg-teal-100";
    case "Completed":
      return "bg-sky-50 text-sky-900 border-sky-200 hover:bg-sky-100";
    case "Pending":
      return "bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100";
    case "Cancelled":
      return "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200";
    case "Rejected":
      return "bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100";
  }
}

interface AdminCalendarViewProps {
  appointments: AdminAppointment[];
  dentists: AdminDentist[];
  todayIso: string;
  onViewAppointment: (appt: AdminAppointment) => void;
}

export function AdminCalendarView({
  appointments,
  dentists,
  todayIso,
  onViewAppointment,
}: AdminCalendarViewProps) {
  const [mode, setMode] = useState<CalendarMode>("month");
  const [cursorIso, setCursorIso] = useState<string>(todayIso);
  const [dentistFilter, setDentistFilter] = useState<string>("All");

  const cursorDate = useMemo(() => parseDateIso(cursorIso), [cursorIso]);

  const filteredAppointments = useMemo(() => {
    if (dentistFilter === "All") return appointments;
    return appointments.filter((a) => a.dentistId === dentistFilter);
  }, [appointments, dentistFilter]);

  const upcomingAppointments = useMemo(() => {
    return [...filteredAppointments]
      .filter((a) => a.dateIso >= todayIso && a.status !== "Cancelled" && a.status !== "Rejected")
      .sort((a, b) => a.dateIso.localeCompare(b.dateIso))
      .slice(0, 6);
  }, [filteredAppointments, todayIso]);

  const appointmentsByDate = useMemo(() => {
    const map = new Map<string, AdminAppointment[]>();
    filteredAppointments.forEach((a) => {
      const list = map.get(a.dateIso) ?? [];
      list.push(a);
      map.set(a.dateIso, list);
    });
    return map;
  }, [filteredAppointments]);

  const navigate = (direction: -1 | 1) => {
    const d = new Date(cursorDate);
    if (mode === "month") {
      d.setMonth(d.getMonth() + direction);
    } else if (mode === "week") {
      d.setDate(d.getDate() + direction * 7);
    } else {
      d.setDate(d.getDate() + direction);
    }
    setCursorIso(toLocalDateIso(d));
  };

  const monthCells = useMemo(() => {
    const year = cursorDate.getFullYear();
    const month = cursorDate.getMonth();
    const first = new Date(year, month, 1);
    const startOffset = first.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{
      iso: string;
      dayNum: number;
      inMonth: boolean;
    }> = [];

    const prevDays = new Date(year, month, 0).getDate();
    for (let i = startOffset - 1; i >= 0; i--) {
      const dayNum = prevDays - i;
      cells.push({
        iso: toLocalDateIso(new Date(year, month - 1, dayNum)),
        dayNum,
        inMonth: false,
      });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        iso: toLocalDateIso(new Date(year, month, d)),
        dayNum: d,
        inMonth: true,
      });
    }
    while (cells.length % 7 !== 0) {
      const nextNum = cells.length - (startOffset + daysInMonth) + 1;
      cells.push({
        iso: toLocalDateIso(new Date(year, month + 1, nextNum)),
        dayNum: nextNum,
        inMonth: false,
      });
    }
    return cells;
  }, [cursorDate]);

  const weekDays = useMemo(() => {
    const start = new Date(cursorDate);
    start.setDate(cursorDate.getDate() - cursorDate.getDay());
    return Array.from({ length: 7 }).map((_, idx) => {
      const d = new Date(start);
      d.setDate(start.getDate() + idx);
      return {
        iso: toLocalDateIso(d),
        label: d.toLocaleDateString("en-IN", { weekday: "short" }),
        dayNum: d.toLocaleDateString("en-IN", { day: "2-digit" }),
        month: d.toLocaleDateString("en-IN", { month: "short" }),
      };
    });
  }, [cursorDate]);

  const headingLabel = useMemo(() => {
    if (mode === "month") {
      return cursorDate.toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric",
      });
    }
    if (mode === "week") {
      const first = weekDays[0];
      const last = weekDays[6];
      return `${first.dayNum} ${first.month} – ${last.dayNum} ${last.month}`;
    }
    return cursorDate.toLocaleDateString("en-IN", {
      weekday: "long",
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  }, [mode, cursorDate, weekDays]);

  const daySchedule = appointmentsByDate.get(cursorIso) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
            Schedule Planner • DEMO DATA
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            Appointment{" "}
            <span className="font-serif italic font-normal text-teal-600">
              Calendar
            </span>
          </h1>
        </div>

        {/* Dentist Filter & View Switcher */}
        <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
          <select
            aria-label="Filter calendar by dentist"
            value={dentistFilter}
            onChange={(e) => setDentistFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-navy-900 focus:outline-none focus:border-teal-600 shadow-sm"
          >
            <option value="All">All Dentists</option>
            {dentists.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <div
            role="tablist"
            aria-label="Calendar view mode"
            className="inline-flex rounded-xl bg-white border border-slate-200 p-1 shadow-sm"
          >
          {(
            [
              { key: "month", label: "Monthly" },
              { key: "week", label: "Weekly" },
              { key: "day", label: "Daily" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={mode === tab.key}
              onClick={() => setMode(tab.key)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                mode === tab.key
                  ? "bg-navy-900 text-white"
                  : "text-slate-600 hover:text-navy-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
          </div>
        </div>
      </div>

      {/* Navigation & Legend Card */}
      <div className="rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="px-3.5 sm:px-5 py-3 sm:py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <CalendarDays className="w-5 h-5 text-teal-600" aria-hidden="true" />
            <h2 className="text-base sm:text-lg font-extrabold text-navy-900">
              {headingLabel}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCursorIso(todayIso)}
              className="px-3 py-1.5 rounded-lg bg-teal-50 text-teal-800 border border-teal-200 text-xs font-bold hover:bg-teal-100 cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Previous period"
              className="w-9 h-9 rounded-xl border border-slate-200 flex items-center justify-center text-navy-900 hover:bg-slate-50 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate(1)}
              aria-label="Next period"
              className="w-9 h-9 rounded-xl border border-slate-200 flex items-center justify-center text-navy-900 hover:bg-slate-50 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Status Legend */}
        <div className="px-3.5 sm:px-5 py-2 bg-slate-50/80 border-b border-slate-100 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] font-semibold text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-teal-600" />
            Confirmed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            Pending
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-600" />
            Completed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
            Cancelled
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            Rejected
          </span>
        </div>

        {/* MONTHLY VIEW */}
        {mode === "month" && (
          <div className="overflow-x-auto">
            <div className="min-w-[680px]">
              <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50/50">
                {WEEKDAYS.map((wd) => (
                  <div
                    key={wd}
                    className="py-2.5 px-3 text-[11px] font-extrabold uppercase tracking-wider text-slate-600"
                  >
                    {wd}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {monthCells.map((cell) => {
                  const list = appointmentsByDate.get(cell.iso) ?? [];
                  const isToday = cell.iso === todayIso;
                  return (
                    <div
                      key={cell.iso}
                      className={`min-h-[112px] p-2 border-r border-b border-slate-100 space-y-1.5 ${
                        cell.inMonth ? "bg-white" : "bg-slate-50/60"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => {
                            setCursorIso(cell.iso);
                            setMode("day");
                          }}
                          className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center cursor-pointer transition-colors ${
                            isToday
                              ? "bg-navy-900 text-white"
                              : cell.inMonth
                              ? "text-navy-900 hover:bg-teal-50"
                              : "text-slate-400"
                          }`}
                        >
                          {cell.dayNum}
                        </button>
                        {list.length > 0 && (
                          <span className="text-[10px] font-bold text-slate-400">
                            {list.length}
                          </span>
                        )}
                      </div>

                      <div className="space-y-1">
                        {list.slice(0, 3).map((appt) => (
                          <button
                            key={appt.id}
                            type="button"
                            onClick={() => onViewAppointment(appt)}
                            className={`w-full text-left px-2 py-1 rounded-lg border text-[11px] font-semibold truncate transition-colors cursor-pointer ${statusChipStyle(
                              appt.status
                            )}`}
                          >
                            {appt.timeSlot} • {appt.patientName}
                          </button>
                        ))}
                        {list.length > 3 && (
                          <button
                            type="button"
                            onClick={() => {
                              setCursorIso(cell.iso);
                              setMode("day");
                            }}
                            className="text-[10px] font-bold text-teal-700 hover:underline px-1 cursor-pointer"
                          >
                            +{list.length - 3} more
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* WEEKLY VIEW */}
        {mode === "week" && (
          <div className="overflow-x-auto">
            <div className="min-w-[760px] grid grid-cols-7 divide-x divide-slate-100">
              {weekDays.map((day) => {
                const list = appointmentsByDate.get(day.iso) ?? [];
                const isToday = day.iso === todayIso;
                return (
                  <div key={day.iso} className="min-h-[340px] flex flex-col">
                    <button
                      type="button"
                      onClick={() => {
                        setCursorIso(day.iso);
                        setMode("day");
                      }}
                      className={`p-3 border-b border-slate-100 text-center transition-colors cursor-pointer ${
                        isToday
                          ? "bg-navy-900 text-white"
                          : "bg-slate-50/70 hover:bg-teal-50/50 text-navy-900"
                      }`}
                    >
                      <span
                        className={`block text-[10px] font-bold uppercase ${
                          isToday ? "text-teal-300" : "text-slate-500"
                        }`}
                      >
                        {day.label}
                      </span>
                      <span className="block text-base font-extrabold">
                        {day.dayNum} {day.month}
                      </span>
                    </button>

                    <div className="p-2.5 space-y-2 flex-1 bg-white">
                      {list.length === 0 ? (
                        <p className="text-[11px] text-slate-400 text-center pt-6">
                          No slots
                        </p>
                      ) : (
                        list.map((appt) => (
                          <button
                            key={appt.id}
                            type="button"
                            onClick={() => onViewAppointment(appt)}
                            className={`w-full text-left rounded-xl border p-2.5 space-y-1 transition-colors cursor-pointer ${statusChipStyle(
                              appt.status
                            )}`}
                          >
                            <p className="text-[11px] font-extrabold">
                              {appt.timeSlot}
                            </p>
                            <p className="text-xs font-bold truncate">
                              {appt.patientName}
                            </p>
                            <p className="text-[10px] opacity-80 truncate">
                              {appt.treatmentName}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* DAILY SCHEDULE */}
        {mode === "day" && (
          <div className="p-5 sm:p-6 space-y-3">
            {daySchedule.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <p className="text-sm font-bold text-navy-900">
                  No fictional appointments scheduled on this date
                </p>
                <p className="text-xs text-slate-500">
                  Use the arrows above or click &ldquo;Today&rdquo; to inspect
                  populated demo dates.
                </p>
              </div>
            ) : (
              daySchedule.map((appt) => (
                <button
                  key={appt.id}
                  type="button"
                  onClick={() => onViewAppointment(appt)}
                  className="w-full text-left rounded-2xl border border-slate-200 bg-white hover:border-teal-500 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all cursor-pointer shadow-sm"
                >
                  <div className="flex items-start gap-4">
                    <div className="px-3 py-2 rounded-xl bg-teal-50 border border-teal-100 text-teal-800 text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{appt.timeSlot}</span>
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-500">
                          {appt.id}
                        </span>
                        <span className="text-sm sm:text-base font-extrabold text-navy-900">
                          {appt.patientName}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                        {appt.treatmentName} • {appt.dentistName}
                      </p>
                    </div>
                  </div>

                  <AppointmentStatusBadge status={appt.status} />
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Upcoming Appointments Strip */}
      <section className="rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-extrabold text-navy-900">
            Upcoming Active Appointments ({upcomingAppointments.length})
          </h2>
          <span className="text-[11px] font-semibold text-slate-500">
            Filtered by {dentistFilter === "All" ? "All Dentists" : "Selected Dentist"}
          </span>
        </div>
        {upcomingAppointments.length === 0 ? (
          <p className="text-xs text-slate-500">
            No upcoming demo bookings match this filter.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {upcomingAppointments.map((appt) => (
              <button
                key={appt.id}
                type="button"
                onClick={() => onViewAppointment(appt)}
                className="text-left rounded-2xl border border-slate-200/80 bg-slate-50/70 hover:border-teal-500 p-3.5 space-y-1.5 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-navy-900">
                    {appt.id}
                  </span>
                  <AppointmentStatusBadge status={appt.status} />
                </div>
                <p className="text-sm font-bold text-navy-900 truncate">
                  {appt.patientName}
                </p>
                <p className="text-xs text-slate-600 truncate">
                  {appt.treatmentName} • {appt.dentistName}
                </p>
                <p className="text-xs font-bold text-teal-700">
                  {formatDateHuman(appt.dateIso)} • {appt.timeSlot}
                </p>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
