"use client";

import { useState, useMemo, useRef } from "react";
import {
  Search,
  Eye,
  Check,
  X,
  Ban,
  CalendarClock,
  FilterX,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
} from "lucide-react";
import type {
  AdminAppointment,
  AdminAppointmentStatus,
  AdminDentist,
} from "@/data/adminMockData";
import { formatDateHuman } from "@/lib/availability";
import { AppointmentStatusBadge } from "./StatusBadge";

interface AppointmentsTableProps {
  appointments: AdminAppointment[];
  dentists: AdminDentist[];
  todayIso: string;
  onView: (appt: AdminAppointment) => void;
  onUpdateStatus: (id: string, status: AdminAppointmentStatus) => void;
  onReschedule: (appt: AdminAppointment) => void;
  onRestoreSampleData?: () => void;
}

const STATUS_FILTERS: Array<"All" | AdminAppointmentStatus> = [
  "All",
  "Pending",
  "Confirmed",
  "Completed",
  "Cancelled",
  "Rejected",
];

type SortOption =
  | "default"
  | "date-asc"
  | "date-desc"
  | "patient-asc"
  | "status";

const PAGE_SIZE = 7;

export function AppointmentsTable({
  appointments,
  dentists,
  todayIso,
  onView,
  onUpdateStatus,
  onReschedule,
  onRestoreSampleData,
}: AppointmentsTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "All" | AdminAppointmentStatus
  >("All");
  const [dentistFilter, setDentistFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("default");
  const [currentPage, setCurrentPage] = useState(1);

  // Destructive confirmation dialog state (Reject / Cancel)
  const [confirmAction, setConfirmAction] = useState<{
    appt: AdminAppointment;
    targetStatus: "Rejected" | "Cancelled";
  } | null>(null);

  // Duplicate submission prevention ref
  const actionLockRef = useRef<string | null>(null);

  const triggerStatusUpdate = (
    id: string,
    status: AdminAppointmentStatus
  ) => {
    const key = `${id}:${status}`;
    if (actionLockRef.current === key) return;
    actionLockRef.current = key;
    onUpdateStatus(id, status);
    setTimeout(() => {
      if (actionLockRef.current === key) actionLockRef.current = null;
    }, 350);
  };

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = appointments.filter((appt) => {
      if (statusFilter !== "All" && appt.status !== statusFilter) return false;
      if (dentistFilter !== "All" && appt.dentistId !== dentistFilter) {
        return false;
      }
      if (dateFilter && appt.dateIso !== dateFilter) return false;
      if (!q) return true;
      return (
        appt.id.toLowerCase().includes(q) ||
        appt.patientName.toLowerCase().includes(q) ||
        appt.phone.toLowerCase().includes(q) ||
        appt.dentistName.toLowerCase().includes(q) ||
        appt.treatmentName.toLowerCase().includes(q)
      );
    });

    if (sortBy === "date-asc") {
      return [...list].sort((a, b) => a.dateIso.localeCompare(b.dateIso));
    }
    if (sortBy === "date-desc") {
      return [...list].sort((a, b) => b.dateIso.localeCompare(a.dateIso));
    }
    if (sortBy === "patient-asc") {
      return [...list].sort((a, b) =>
        a.patientName.localeCompare(b.patientName)
      );
    }
    if (sortBy === "status") {
      return [...list].sort((a, b) => a.status.localeCompare(b.status));
    }
    return list;
  }, [
    appointments,
    searchQuery,
    statusFilter,
    dentistFilter,
    dateFilter,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRows = filteredAndSorted.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    statusFilter !== "All" ||
    dentistFilter !== "All" ||
    dateFilter !== "" ||
    sortBy !== "default";

  const resetAllFilters = () => {
    setSearchQuery("");
    setStatusFilter("All");
    setDentistFilter("All");
    setDateFilter("");
    setSortBy("default");
    setCurrentPage(1);
  };

  return (
    <div className="space-y-5">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
          Schedule Queue • DEMO DATA
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
          Appointments{" "}
          <span className="font-serif italic font-normal text-teal-600">
            Management
          </span>
        </h1>
      </div>

      {/* Filter, Search & Sort Toolbar */}
      <div className="rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 p-3.5 sm:p-5 shadow-sm space-y-3.5">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-0 max-w-md">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search demo appointments"
              placeholder="Search ID, patient, phone, dentist, treatment..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2.5 text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20"
            />
          </div>

          {/* Dentist, Date & Sort Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter appointments by dentist"
              value={dentistFilter}
              onChange={(e) => {
                setDentistFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-navy-900 focus:outline-none focus:border-teal-600 max-w-[180px]"
            >
              <option value="All">All Dentists</option>
              {dentists.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                setDateFilter((prev) => (prev === todayIso ? "" : todayIso));
                setCurrentPage(1);
              }}
              className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                dateFilter === todayIso
                  ? "bg-teal-600 text-white border-teal-600"
                  : "bg-slate-50 text-navy-900 border-slate-200 hover:border-teal-500"
              }`}
            >
              Today Only
            </button>

            <input
              type="date"
              aria-label="Filter appointments by date"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-navy-900 focus:outline-none focus:border-teal-600"
            />

            <select
              aria-label="Sort demo appointments"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-navy-900 focus:outline-none focus:border-teal-600"
            >
              <option value="default">Sort: Latest Added</option>
              <option value="date-asc">Sort: Date (Earliest)</option>
              <option value="date-desc">Sort: Date (Latest)</option>
              <option value="patient-asc">Sort: Patient (A–Z)</option>
              <option value="status">Sort: Status</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                <FilterX className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        {/* Status Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div
            className="flex flex-wrap gap-1.5 sm:gap-2"
            role="tablist"
            aria-label="Filter by status"
          >
            {STATUS_FILTERS.map((status) => {
              const active = statusFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setStatusFilter(status);
                    setCurrentPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? "bg-navy-900 text-white shadow-sm"
                      : "bg-slate-100 text-slate-600 hover:bg-teal-50 hover:text-teal-800"
                  }`}
                >
                  {status}
                </button>
              );
            })}
          </div>
          <span className="text-xs font-semibold text-slate-500">
            Showing {paginatedRows.length} of {filteredAndSorted.length} matching
            demo records
          </span>
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden lg:block rounded-3xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                <th className="py-2.5 px-2.5">Ref ID</th>
                <th className="py-2.5 px-2.5">Patient</th>
                <th className="py-2.5 px-2.5">Phone (Demo)</th>
                <th className="py-2.5 px-2.5">Dentist</th>
                <th className="py-2.5 px-2.5">Treatment</th>
                <th className="py-2.5 px-2.5">Date &amp; Time</th>
                <th className="py-2.5 px-2.5">Created</th>
                <th className="py-2.5 px-2.5">Status</th>
                <th className="py-2.5 px-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paginatedRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="py-12 text-center text-slate-500 text-sm space-y-3"
                  >
                    <p>
                      {appointments.length === 0
                        ? "No demo appointments stored in browser localStorage."
                        : "No fictional appointments match your current search or filters."}
                    </p>
                    {appointments.length === 0 && onRestoreSampleData && (
                      <button
                        type="button"
                        onClick={onRestoreSampleData}
                        className="px-4 py-2 rounded-xl bg-navy-900 text-white text-xs font-bold hover:bg-teal-700 cursor-pointer"
                      >
                        Restore Sample Demo Records
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                paginatedRows.map((appt) => (
                  <tr
                    key={appt.id}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="py-2.5 px-2.5 whitespace-nowrap">
                      <span className="font-mono text-[11px] font-bold text-navy-900 bg-slate-100 px-1.5 py-0.5 rounded">
                        {appt.id}
                      </span>
                    </td>
                    <td
                      title={appt.patientName}
                      className="py-2.5 px-2.5 font-bold text-navy-900"
                    >
                      <div className="flex items-center gap-1">
                        <span className="truncate max-w-[108px]">
                          {appt.patientName}
                        </span>
                        {appt.source === "Website Demo Booking" && (
                          <span className="text-[9px] font-extrabold px-1 py-0.5 rounded bg-teal-100 text-teal-800 shrink-0">
                            NEW
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-2.5 text-[11px] text-slate-600 whitespace-nowrap">
                      {appt.phone}
                    </td>
                    <td
                      title={appt.dentistName}
                      className="py-2.5 px-2.5 text-slate-700 font-medium"
                    >
                      <span className="truncate block max-w-[105px]">
                        {appt.dentistName}
                      </span>
                    </td>
                    <td
                      title={appt.treatmentName}
                      className="py-2.5 px-2.5 text-slate-700"
                    >
                      <span className="truncate block max-w-[105px]">
                        {appt.treatmentName}
                      </span>
                    </td>
                    <td className="py-2.5 px-2.5 text-[11px] whitespace-nowrap">
                      <span className="block font-semibold text-navy-900">
                        {appt.dateIso}
                      </span>
                      <span className="text-teal-700 font-semibold">
                        {appt.timeSlot}
                      </span>
                    </td>
                    <td className="py-2.5 px-2.5 text-[10px] text-slate-500 whitespace-nowrap">
                      {appt.createdAtLabel}
                    </td>
                    <td className="py-2.5 px-2.5">
                      <AppointmentStatusBadge status={appt.status} />
                    </td>
                    <td className="py-2.5 px-2.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onView(appt)}
                          title="View appointment"
                          aria-label={`View ${appt.id}`}
                          className="p-1 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => triggerStatusUpdate(appt.id, "Confirmed")}
                          disabled={appt.status === "Confirmed"}
                          title="Approve appointment"
                          aria-label={`Approve ${appt.id}`}
                          className="p-1 rounded-md bg-teal-50 text-teal-700 border border-teal-200 hover:bg-teal-600 hover:text-white disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => triggerStatusUpdate(appt.id, "Completed")}
                          disabled={
                            appt.status === "Completed" ||
                            appt.status === "Cancelled" ||
                            appt.status === "Rejected"
                          }
                          title="Mark Completed"
                          aria-label={`Complete ${appt.id}`}
                          className="p-1 rounded-md bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-600 hover:text-white disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                        >
                          <BadgeCheck className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmAction({
                              appt,
                              targetStatus: "Rejected",
                            })
                          }
                          disabled={appt.status === "Rejected"}
                          title="Reject appointment"
                          aria-label={`Reject ${appt.id}`}
                          className="p-1 rounded-md bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-600 hover:text-white disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmAction({
                              appt,
                              targetStatus: "Cancelled",
                            })
                          }
                          disabled={appt.status === "Cancelled"}
                          title="Cancel appointment"
                          aria-label={`Cancel ${appt.id}`}
                          className="p-1 rounded-md bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-700 hover:text-white disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                        >
                          <Ban className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onReschedule(appt)}
                          title="Reschedule appointment"
                          aria-label={`Reschedule ${appt.id}`}
                          className="p-1 rounded-md bg-navy-900 text-white hover:bg-teal-700 cursor-pointer transition-colors"
                        >
                          <CalendarClock className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile & Tablet Card Stack */}
      <div className="lg:hidden space-y-3">
        {paginatedRows.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500 space-y-3">
            <p>
              {appointments.length === 0
                ? "No demo appointments stored in browser localStorage."
                : "No fictional appointments match your current search or filters."}
            </p>
            {appointments.length === 0 && onRestoreSampleData && (
              <button
                type="button"
                onClick={onRestoreSampleData}
                className="px-4 py-2 rounded-xl bg-navy-900 text-white text-xs font-bold hover:bg-teal-700 cursor-pointer"
              >
                Restore Sample Demo Records
              </button>
            )}
          </div>
        ) : (
          paginatedRows.map((appt) => (
            <div
              key={appt.id}
              className="rounded-2xl bg-white border border-slate-200/90 p-3.5 sm:p-4 shadow-sm space-y-2.5 sm:space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-xs font-bold text-navy-900 bg-slate-100 px-2 py-0.5 rounded">
                    {appt.id}
                  </span>
                  <h3 className="text-base font-extrabold text-navy-900 mt-1.5">
                    {appt.patientName}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {appt.phone} • Created {appt.createdAtLabel}
                  </p>
                </div>
                <AppointmentStatusBadge status={appt.status} />
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 rounded-xl p-3">
                <div>
                  <span className="text-slate-500 block">Treatment</span>
                  <span className="font-bold text-navy-900">
                    {appt.treatmentName}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Dentist</span>
                  <span className="font-bold text-navy-900">
                    {appt.dentistName}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Date</span>
                  <span className="font-bold text-navy-900">
                    {formatDateHuman(appt.dateIso)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Time</span>
                  <span className="font-bold text-teal-700">{appt.timeSlot}</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => onView(appt)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-navy-900 cursor-pointer"
                >
                  View
                </button>
                {appt.status !== "Confirmed" && (
                  <button
                    type="button"
                    onClick={() => triggerStatusUpdate(appt.id, "Confirmed")}
                    className="px-2.5 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Approve
                  </button>
                )}
                {appt.status !== "Completed" &&
                  appt.status !== "Cancelled" &&
                  appt.status !== "Rejected" && (
                    <button
                      type="button"
                      onClick={() => triggerStatusUpdate(appt.id, "Completed")}
                      className="px-2.5 py-1.5 rounded-lg bg-sky-50 text-sky-800 border border-sky-200 text-xs font-bold cursor-pointer"
                    >
                      Mark Completed
                    </button>
                  )}
                {appt.status !== "Rejected" && (
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmAction({ appt, targetStatus: "Rejected" })
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer"
                  >
                    Reject
                  </button>
                )}
                {appt.status !== "Cancelled" && (
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmAction({ appt, targetStatus: "Cancelled" })
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onReschedule(appt)}
                  className="px-2.5 py-1.5 rounded-lg bg-navy-900 text-white text-xs font-bold cursor-pointer"
                >
                  Reschedule
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-white border border-slate-200/90 px-4 py-3 text-xs font-semibold text-slate-600 shadow-sm">
          <span>
            Page {safePage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-navy-900 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-navy-900 disabled:opacity-40 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Confirmation Dialog Before Destructive Actions (Reject / Cancel) */}
      {confirmAction && (
        <div
          className="fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setConfirmAction(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-action-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white border border-slate-200 p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0">
                <AlertTriangle
                  className="w-5 h-5 text-rose-600"
                  aria-hidden="true"
                />
              </div>
              <div>
                <h3
                  id="confirm-action-title"
                  className="text-lg font-extrabold text-navy-900"
                >
                  Confirm {confirmAction.targetStatus === "Rejected" ? "Reject" : "Cancel"} Appointment?
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                  Mark booking{" "}
                  <strong className="font-mono text-navy-900">
                    {confirmAction.appt.id}
                  </strong>{" "}
                  ({confirmAction.appt.patientName}) as{" "}
                  <strong>{confirmAction.targetStatus}</strong>? Any active
                  scheduled demo reminders for this booking will automatically be
                  cancelled.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Keep Current Status
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerStatusUpdate(
                    confirmAction.appt.id,
                    confirmAction.targetStatus
                  );
                  setConfirmAction(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs sm:text-sm font-bold hover:bg-rose-700 cursor-pointer"
              >
                Yes, Mark {confirmAction.targetStatus}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
