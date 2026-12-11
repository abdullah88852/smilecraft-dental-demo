"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  CalendarClock,
  Clock,
  CheckCircle2,
  XCircle,
  BadgeCheck,
  ArrowRight,
  Check,
  X,
  Eye,
  Sparkles,
  BarChart3,
  PieChart,
} from "lucide-react";
import type {
  AdminAppointment,
  AdminAppointmentStatus,
  AdminDentist,
  AdminTreatment,
} from "@/data/adminMockData";
import { formatDateHuman, parseDateIso, toLocalDateIso } from "@/lib/availability";
import { AppointmentStatusBadge, DentistAvailabilityBadge } from "./StatusBadge";

interface DashboardOverviewProps {
  appointments: AdminAppointment[];
  dentists: AdminDentist[];
  treatments: AdminTreatment[];
  todayIso: string;
  onUpdateStatus: (id: string, status: AdminAppointmentStatus) => void;
  onViewAppointment: (appt: AdminAppointment) => void;
  onOpenSection: (
    section:
      | "appointments"
      | "calendar"
      | "dentists"
      | "notification-history"
  ) => void;
}

export function DashboardOverview({
  appointments,
  dentists,
  treatments,
  todayIso,
  onUpdateStatus,
  onViewAppointment,
  onOpenSection,
}: DashboardOverviewProps) {
  const totalCount = appointments.length;
  const todaysCount = appointments.filter((a) => a.dateIso === todayIso).length;
  const pendingList = appointments.filter((a) => a.status === "Pending");
  const confirmedCount = appointments.filter(
    (a) => a.status === "Confirmed"
  ).length;
  const cancelledCount = appointments.filter(
    (a) => a.status === "Cancelled"
  ).length;
  const completedCount = appointments.filter(
    (a) => a.status === "Completed"
  ).length;
  const rejectedCount = appointments.filter(
    (a) => a.status === "Rejected"
  ).length;

  const kpis = [
    {
      label: "Total Appointments",
      value: totalCount,
      icon: CalendarCheck,
      accent: "bg-navy-900 text-white",
      iconColor: "text-teal-300",
    },
    {
      label: "Today's Appointments",
      value: todaysCount,
      icon: CalendarClock,
      accent: "bg-white text-navy-900 border border-slate-200/90",
      iconColor: "text-teal-600",
    },
    {
      label: "Pending Requests",
      value: pendingList.length,
      icon: Clock,
      accent: "bg-white text-navy-900 border border-amber-200",
      iconColor: "text-amber-600",
    },
    {
      label: "Confirmed",
      value: confirmedCount,
      icon: CheckCircle2,
      accent: "bg-white text-navy-900 border border-teal-200",
      iconColor: "text-teal-600",
    },
    {
      label: "Completed",
      value: completedCount,
      icon: BadgeCheck,
      accent: "bg-white text-navy-900 border border-sky-200",
      iconColor: "text-sky-600",
    },
    {
      label: "Cancelled",
      value: cancelledCount,
      icon: XCircle,
      accent: "bg-white text-navy-900 border border-slate-200/90",
      iconColor: "text-slate-500",
    },
  ];

  // Chart 1: Daily Appointment Trends (7-day rolling window around todayIso)
  const dailyTrends = useMemo(() => {
    const base = parseDateIso(todayIso);
    const items: Array<{ label: string; iso: string; count: number; isToday: boolean }> = [];
    for (let offset = -2; offset <= 4; offset++) {
      const d = new Date(base);
      d.setDate(base.getDate() + offset);
      const iso = toLocalDateIso(d);
      const label = d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
      });
      const count = appointments.filter((a) => a.dateIso === iso).length;
      items.push({ label, iso, count, isToday: offset === 0 });
    }
    const maxVal = Math.max(1, ...items.map((i) => i.count));
    return { items, maxVal };
  }, [appointments, todayIso]);

  // Chart 2: Weekly Booking Trends (Prev 7d / Current 7d / Next 7d buckets)
  const weeklyTrends = useMemo(() => {
    const base = parseDateIso(todayIso);
    const toOffsetIso = (days: number) => {
      const d = new Date(base);
      d.setDate(base.getDate() + days);
      return toLocalDateIso(d);
    };
    const prevStart = toOffsetIso(-7);
    const prevEnd = toOffsetIso(-1);
    const curStart = todayIso;
    const curEnd = toOffsetIso(6);
    const nextStart = toOffsetIso(7);
    const nextEnd = toOffsetIso(13);

    const prevCount = appointments.filter(
      (a) => a.dateIso >= prevStart && a.dateIso <= prevEnd
    ).length;
    const curCount = appointments.filter(
      (a) => a.dateIso >= curStart && a.dateIso <= curEnd
    ).length;
    const nextCount = appointments.filter(
      (a) => a.dateIso >= nextStart && a.dateIso <= nextEnd
    ).length;
    const rows = [
      { label: "Past 7 Days", count: prevCount },
      { label: "This 7-Day Window", count: curCount },
      { label: "Next 7 Days", count: nextCount },
    ];
    const maxVal = Math.max(1, ...rows.map((r) => r.count));
    return { rows, maxVal };
  }, [appointments, todayIso]);

  // Chart 3: Treatment Category Distribution
  const categoryDistribution = useMemo(() => {
    const catMap = new Map<string, string>();
    treatments.forEach((t) => {
      catMap.set(t.id, t.category);
      catMap.set(t.name.toLowerCase(), t.category);
    });
    const counts = new Map<string, number>();
    appointments.forEach((a) => {
      const cat =
        catMap.get(a.treatmentId) ??
        catMap.get(a.treatmentName.toLowerCase()) ??
        "General";
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    });
    const rows = Array.from(counts.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count);
    const maxVal = Math.max(1, ...rows.map((r) => r.count));
    return { rows, maxVal };
  }, [appointments, treatments]);

  // Chart 4: Dentist-wise Appointment Distribution
  const dentistDistribution = useMemo(() => {
    const rows = dentists.map((d) => ({
      id: d.id,
      name: d.name,
      count: appointments.filter(
        (a) => a.dentistId === d.id || a.dentistName === d.name
      ).length,
    }));
    const maxVal = Math.max(1, ...rows.map((r) => r.count));
    return { rows, maxVal };
  }, [appointments, dentists]);

  // Chart 5: Appointment Status Distribution (Donut Chart Data)
  const statusDonut = useMemo(() => {
    const segments = [
      { label: "Confirmed", count: confirmedCount, color: "#0d9488" },
      { label: "Pending", count: pendingList.length, color: "#f59e0b" },
      { label: "Completed", count: completedCount, color: "#0284c7" },
      { label: "Cancelled", count: cancelledCount, color: "#94a3b8" },
      { label: "Rejected", count: rejectedCount, color: "#e11d48" },
    ];
    const total = Math.max(1, totalCount);
    const circumference = 2 * Math.PI * 36;
    let offsetAccum = 0;
    const arcs = segments
      .filter((s) => s.count > 0)
      .map((s) => {
        const dash = (s.count / total) * circumference;
        const arc = {
          ...s,
          dashArray: `${dash} ${circumference - dash}`,
          dashOffset: -offsetAccum,
        };
        offsetAccum += dash;
        return arc;
      });
    return { segments, arcs, circumference, total: totalCount };
  }, [
    confirmedCount,
    pendingList.length,
    completedCount,
    cancelledCount,
    rejectedCount,
    totalCount,
  ]);

  const todaysAppointments = appointments.filter((a) => a.dateIso === todayIso);

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
          Clinic Analytics • DEMO DATA
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
          Dashboard{" "}
          <span className="font-serif italic font-normal text-teal-600">
            Overview
          </span>
        </h1>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2.5 sm:gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          const isDark = kpi.accent.includes("bg-navy-900");
          return (
            <div
              key={kpi.label}
              className={`rounded-2xl p-3.5 sm:p-4 shadow-sm flex flex-col justify-between gap-2.5 ${kpi.accent}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                    isDark
                      ? "bg-white/10 text-teal-300"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  DEMO DATA
                </span>
                <Icon
                  className={`w-4 h-4 sm:w-5 sm:h-5 ${kpi.iconColor}`}
                  aria-hidden="true"
                />
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  {kpi.value}
                </p>
                <p
                  className={`text-[11px] sm:text-xs font-semibold mt-0.5 ${
                    isDark ? "text-slate-300" : "text-slate-600"
                  }`}
                >
                  {kpi.label}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Calculated Analytics Charts (5 Visualizations) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Daily Trends + Weekly Trends */}
        <section className="lg:col-span-7 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 p-4 sm:p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-teal-700">
                Live Dataset Analytics • DEMO DATA
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-navy-900 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-teal-600" aria-hidden="true" />
                <span>Daily &amp; Weekly Booking Trends</span>
              </h2>
            </div>
            <span className="text-[11px] font-semibold text-slate-500">
              {totalCount} total records
            </span>
          </div>

          {/* Daily Vertical Bar Chart */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-600">
              Daily Appointment Volume (7-Day Window)
            </p>
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2 items-end h-32 pt-3 border-b border-slate-100 pb-2">
              {dailyTrends.items.map((item) => {
                const pct = Math.round((item.count / dailyTrends.maxVal) * 100);
                return (
                  <div
                    key={item.iso}
                    className="flex flex-col items-center justify-end h-full gap-1"
                  >
                    <span className="text-[10px] font-extrabold text-navy-900">
                      {item.count}
                    </span>
                    <div className="w-full max-w-[34px] flex-1 flex items-end bg-slate-100 rounded-t-lg overflow-hidden">
                      <div
                        className={`w-full rounded-t-lg transition-all duration-300 ${
                          item.isToday ? "bg-navy-900" : "bg-teal-500"
                        }`}
                        style={{ height: `${Math.max(item.count > 0 ? 16 : 4, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2 text-center">
              {dailyTrends.items.map((item) => (
                <span
                  key={item.iso}
                  className={`text-[10px] font-semibold truncate ${
                    item.isToday ? "text-teal-700 font-extrabold" : "text-slate-500"
                  }`}
                >
                  {item.isToday ? "Today" : item.label}
                </span>
              ))}
            </div>
          </div>

          {/* Weekly Rolling Comparison */}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <p className="text-xs font-bold text-slate-600">
              Weekly Booking Distribution
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {weeklyTrends.rows.map((row) => {
                const pct = Math.round((row.count / weeklyTrends.maxVal) * 100);
                return (
                  <div
                    key={row.label}
                    className="rounded-xl bg-slate-50 border border-slate-200/70 p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-600">
                        {row.label}
                      </span>
                      <span className="font-extrabold text-navy-900">
                        {row.count}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-teal-600 transition-all duration-300"
                        style={{ width: `${row.count > 0 ? Math.max(12, pct) : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Status Donut + Dentist + Category Distribution */}
        <section className="lg:col-span-5 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 p-4 sm:p-6 shadow-sm space-y-5">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-teal-700">
              Status &amp; Resource Mix • DEMO DATA
            </span>
            <h2 className="text-base sm:text-lg font-extrabold text-navy-900 flex items-center gap-2">
              <PieChart className="w-4 h-4 text-teal-600" aria-hidden="true" />
              <span>Status, Dentist &amp; Category Breakdown</span>
            </h2>
          </div>

          {/* Status Donut SVG */}
          <div className="flex items-center gap-4 bg-slate-50 rounded-2xl p-3.5 border border-slate-200/70">
            <svg
              viewBox="0 0 100 100"
              className="w-24 h-24 shrink-0 -rotate-90"
              role="img"
              aria-label="Appointment status distribution chart"
            >
              <circle
                cx="50"
                cy="50"
                r="36"
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="12"
              />
              {statusDonut.arcs.map((arc) => (
                <circle
                  key={arc.label}
                  cx="50"
                  cy="50"
                  r="36"
                  fill="none"
                  stroke={arc.color}
                  strokeWidth="12"
                  strokeDasharray={arc.dashArray}
                  strokeDashoffset={arc.dashOffset}
                />
              ))}
            </svg>
            <div className="flex-1 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
              {statusDonut.segments.map((seg) => (
                <div
                  key={seg.label}
                  className="flex items-center justify-between gap-1"
                >
                  <span className="inline-flex items-center gap-1.5 text-slate-600 truncate">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span className="truncate">{seg.label}</span>
                  </span>
                  <span className="font-extrabold text-navy-900">{seg.count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Dentist-Wise Distribution */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-600">
              Dentist-Wise Appointments
            </p>
            <div className="space-y-2">
              {dentistDistribution.rows.map((d) => {
                const pct = Math.round(
                  (d.count / dentistDistribution.maxVal) * 100
                );
                return (
                  <div key={d.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-navy-900 truncate max-w-[200px]">
                        {d.name}
                      </span>
                      <span className="font-extrabold text-teal-700">
                        {d.count}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-navy-900 transition-all duration-300"
                        style={{ width: `${d.count > 0 ? Math.max(10, pct) : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Treatment Category Distribution */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <p className="text-xs font-bold text-slate-600">
              Treatment Category Share
            </p>
            {categoryDistribution.rows.length === 0 ? (
              <p className="text-xs text-slate-400">No appointment data</p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {categoryDistribution.rows.map((row) => (
                  <div
                    key={row.category}
                    className="rounded-xl bg-teal-50/70 border border-teal-100 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="font-semibold text-navy-900 truncate">
                      {row.category}
                    </span>
                    <span className="font-extrabold text-teal-800">
                      {row.count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Main Split Action Panels */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Pending Requests Queue */}
        <section
          aria-labelledby="pending-queue-heading"
          className="xl:col-span-7 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-sm overflow-hidden flex flex-col"
        >
          <div className="px-4 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                Action Queue • Demo Data
              </p>
              <h2
                id="pending-queue-heading"
                className="text-base sm:text-lg font-extrabold text-navy-900"
              >
                Pending Appointment Requests ({pendingList.length})
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onOpenSection("appointments")}
              className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:text-navy-900 cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {pendingList.length === 0 ? (
            <div className="p-8 text-center space-y-3 flex-1 flex flex-col items-center justify-center">
              <p className="text-sm font-semibold text-navy-900">
                All demo requests have been triaged.
              </p>
              <Link
                href="/book-appointment"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-50 text-teal-800 text-xs font-bold border border-teal-200 hover:bg-teal-100"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Submit a New Website Demo Booking</span>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingList.slice(0, 5).map((appt) => (
                <div
                  key={appt.id}
                  className="px-4 sm:px-6 py-3.5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-navy-900 bg-slate-100 px-2 py-0.5 rounded">
                        {appt.id}
                      </span>
                      <span className="text-sm font-extrabold text-navy-900">
                        {appt.patientName}
                      </span>
                      {appt.source === "Website Demo Booking" && (
                        <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-teal-100 text-teal-800">
                          New from Website
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600">
                      {appt.treatmentName} • {appt.dentistName} •{" "}
                      <strong className="text-navy-900">
                        {formatDateHuman(appt.dateIso)} at {appt.timeSlot}
                      </strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onViewAppointment(appt)}
                      aria-label={`View ${appt.id}`}
                      className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(appt.id, "Confirmed")}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(appt.id, "Rejected")}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold hover:bg-rose-100 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Today's Schedule + Dentist Snapshot */}
        <div className="xl:col-span-5 space-y-5">
          <section className="rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
            <div className="px-4 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                  Today • Demo Data
                </p>
                <h2 className="text-base font-extrabold text-navy-900">
                  Today&apos;s Schedule ({todaysAppointments.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onOpenSection("calendar")}
                className="text-xs font-bold text-teal-700 hover:text-navy-900 cursor-pointer"
              >
                Open Calendar
              </button>
            </div>
            <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
              {todaysAppointments.length === 0 ? (
                <p className="p-6 text-xs text-slate-500 text-center">
                  No demo appointments for today.
                </p>
              ) : (
                todaysAppointments.map((appt) => (
                  <button
                    key={appt.id}
                    type="button"
                    onClick={() => onViewAppointment(appt)}
                    className="w-full text-left px-4 sm:px-6 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-teal-700">
                        {appt.timeSlot}
                      </p>
                      <p className="text-sm font-bold text-navy-900 truncate">
                        {appt.patientName}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {appt.treatmentName}
                      </p>
                    </div>
                    <AppointmentStatusBadge status={appt.status} />
                  </button>
                ))
              )}
            </div>
          </section>

          <section className="rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
            <div className="px-4 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-extrabold text-navy-900">
                Dentist Availability (Demo)
              </h2>
              <button
                type="button"
                onClick={() => onOpenSection("dentists")}
                className="text-xs font-bold text-teal-700 hover:text-navy-900 cursor-pointer"
              >
                Manage
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {dentists.map((d) => (
                <div
                  key={d.id}
                  className="px-4 sm:px-6 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-navy-900 truncate">
                      {d.name}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {d.specialisation}
                    </p>
                  </div>
                  <DentistAvailabilityBadge availability={d.availability} />
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
