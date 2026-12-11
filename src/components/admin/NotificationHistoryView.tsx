"use client";

import { useState, useMemo } from "react";
import {
  Search,
  Eye,
  X,
  FilterX,
  Info,
  MessageCircle,
} from "lucide-react";
import type {
  DemoNotificationRecord,
  NotificationDeliveryStatus,
  NotificationType,
} from "@/data/adminMockData";
import { NotificationStatusBadge } from "./StatusBadge";

interface NotificationHistoryViewProps {
  notifications: DemoNotificationRecord[];
}

const TYPE_FILTERS: Array<"All" | NotificationType> = [
  "All",
  "Appointment Confirmation",
  "Appointment Reminder",
  "Reschedule Notification",
  "Cancellation Notification",
];

const STATUS_FILTERS: Array<"All" | NotificationDeliveryStatus> = [
  "All",
  "Scheduled (Demo)",
  "Due (Demo)",
  "Completed (Simulated)",
  "Cancelled",
  "Failed (Simulated)",
];

export function NotificationHistoryView({
  notifications,
}: NotificationHistoryViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"All" | NotificationType>("All");
  const [statusFilter, setStatusFilter] = useState<
    "All" | NotificationDeliveryStatus
  >("All");
  const [previewRecord, setPreviewRecord] =
    useState<DemoNotificationRecord | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notifications.filter((n) => {
      if (typeFilter !== "All" && n.type !== typeFilter) return false;
      if (statusFilter !== "All" && n.status !== statusFilter) return false;
      if (!q) return true;
      return (
        n.id.toLowerCase().includes(q) ||
        n.bookingRef.toLowerCase().includes(q) ||
        n.patientName.toLowerCase().includes(q) ||
        n.type.toLowerCase().includes(q) ||
        n.messagePreview.toLowerCase().includes(q)
      );
    });
  }, [notifications, searchQuery, typeFilter, statusFilter]);

  const hasFilters =
    searchQuery.trim() !== "" ||
    typeFilter !== "All" ||
    statusFilter !== "All";

  return (
    <div className="space-y-5">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
          Simulated Log • Fictional Demo Data Only
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
          Notification{" "}
          <span className="font-serif italic font-normal text-teal-600">
            History
          </span>
        </h1>
      </div>

      {/* Simulated Log Disclaimer */}
      <div
        role="note"
        className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5 text-xs text-amber-950"
      >
        <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          <strong>All entries below are simulated (DEMO MODE).</strong> No real
          WhatsApp API requests or external SMS deliveries occurred. Contacts are
          masked fictional demo numbers.
        </span>
      </div>

      {/* Search & Filters */}
      <div className="rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 p-3.5 sm:p-5 shadow-sm space-y-3.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search simulated notifications"
              placeholder="Search Notification ID, Booking Ref, patient..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2.5 text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-600"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by notification type"
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as "All" | NotificationType)
              }
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-navy-900 focus:outline-none focus:border-teal-600"
            >
              {TYPE_FILTERS.map((t) => (
                <option key={t} value={t}>
                  {t === "All" ? "All Types" : t}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by notification status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(
                  e.target.value as "All" | NotificationDeliveryStatus
                )
              }
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-navy-900 focus:outline-none focus:border-teal-600"
            >
              {STATUS_FILTERS.map((s) => (
                <option key={s} value={s}>
                  {s === "All" ? "All Statuses" : s}
                </option>
              ))}
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setTypeFilter("All");
                  setStatusFilter("All");
                }}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                <FilterX className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>
        <p className="text-xs font-semibold text-slate-500">
          Showing {filtered.length} of {notifications.length} simulated logs
        </p>
      </div>

      {/* Desktop Table */}
      <div className="hidden lg:block rounded-3xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-3">Notification ID</th>
                <th className="py-3 px-3">Booking Ref</th>
                <th className="py-3 px-3">Notification Type</th>
                <th className="py-3 px-3">Recipient (Masked)</th>
                <th className="py-3 px-3">Scheduled Time (IST)</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Created Time</th>
                <th className="py-3 px-3 text-right">Preview</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-10 text-center text-slate-500 text-sm"
                  >
                    No simulated notification logs match the current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((n) => (
                  <tr
                    key={n.id}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="py-3 px-3 font-mono text-[11px] font-bold text-navy-900 whitespace-nowrap">
                      {n.id}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="font-mono text-[11px] font-bold bg-slate-100 px-1.5 py-0.5 rounded text-navy-900">
                        {n.bookingRef}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-semibold text-navy-900">
                      <span className="block">{n.type}</span>
                      <span className="text-[11px] text-slate-500 font-normal">
                        {n.patientName}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-[11px] text-slate-600 whitespace-nowrap">
                      {n.recipientMasked}
                    </td>
                    <td className="py-3 px-3 text-[11px] whitespace-nowrap">
                      <span className="block font-semibold text-navy-900">
                        {n.scheduledLabel}
                      </span>
                      {n.remainingLabel && (
                        <span className="text-[10px] text-teal-700 font-medium">
                          {n.remainingLabel}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <NotificationStatusBadge status={n.status} />
                    </td>
                    <td className="py-3 px-3 text-[11px] text-slate-500 whitespace-nowrap">
                      {n.createdAtLabel}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => setPreviewRecord(n)}
                        aria-label={`Preview message ${n.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-50 text-teal-800 border border-teal-200 text-[11px] font-bold hover:bg-navy-900 hover:text-white cursor-pointer transition-colors"
                      >
                        <Eye className="w-3 h-3" aria-hidden="true" />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="lg:hidden space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
            No simulated notification logs match the current filter.
          </div>
        ) : (
          filtered.map((n) => (
            <div
              key={n.id}
              className="rounded-2xl bg-white border border-slate-200/90 p-3.5 shadow-sm space-y-2.5 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono font-bold text-navy-900">
                    {n.id}
                  </span>{" "}
                  &bull;{" "}
                  <span className="font-mono font-bold text-teal-700">
                    {n.bookingRef}
                  </span>
                  <p className="text-sm font-extrabold text-navy-900 mt-1">
                    {n.type}
                  </p>
                  <p className="text-slate-500">
                    {n.patientName} &bull; {n.recipientMasked}
                  </p>
                </div>
                <NotificationStatusBadge status={n.status} />
              </div>

              <div className="rounded-xl bg-slate-50 p-2.5 space-y-1">
                <p>
                  <strong className="text-navy-900">Scheduled (IST):</strong>{" "}
                  {n.scheduledLabel}
                </p>
                {n.remainingLabel && (
                  <p className="text-teal-700 font-semibold">
                    {n.remainingLabel}
                  </p>
                )}
                <p className="text-slate-500">Created: {n.createdAtLabel}</p>
              </div>

              <button
                type="button"
                onClick={() => setPreviewRecord(n)}
                className="w-full py-2 rounded-xl bg-teal-50 text-teal-800 border border-teal-200 font-bold cursor-pointer"
              >
                Inspect Simulated Message
              </button>
            </div>
          ))
        )}
      </div>

      {/* Message Inspection Modal */}
      {previewRecord && (
        <div
          className="fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewRecord(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="notif-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white border border-slate-200 p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-navy-900 bg-slate-100 px-2 py-0.5 rounded">
                    {previewRecord.id}
                  </span>
                  <NotificationStatusBadge status={previewRecord.status} />
                </div>
                <h3
                  id="notif-modal-title"
                  className="text-lg font-extrabold text-navy-900 mt-1.5"
                >
                  {previewRecord.type}
                </h3>
                <p className="text-xs text-slate-500">
                  Booking {previewRecord.bookingRef} &bull;{" "}
                  {previewRecord.recipientMasked}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewRecord(null)}
                aria-label="Close message preview"
                className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#ECF7F4] border border-teal-200 p-3.5 space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-teal-900">
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Simulated WhatsApp Preview (Not Sent)</span>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs text-slate-800 bg-white rounded-xl p-3 border border-teal-100 leading-relaxed">
                {previewRecord.messagePreview}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
