"use client";

import { useState, useMemo } from "react";
import {
  BellRing,
  MessageCircle,
  Clock,
  ShieldAlert,
  ArrowRight,
  Info,
} from "lucide-react";
import type {
  AdminAppointment,
  DemoNotificationRecord,
  DemoNotificationSettings,
  ReminderLeadMinutes,
} from "@/data/adminMockData";
import {
  buildSimulatedConfirmationMessage,
  buildSimulatedReminderMessage,
  calculateDemoReminderSchedule,
} from "@/lib/notifications";
import { NotificationStatusBadge } from "./StatusBadge";

interface NotificationSettingsViewProps {
  settings: DemoNotificationSettings;
  appointments: AdminAppointment[];
  notifications: DemoNotificationRecord[];
  onUpdateSettings: (updates: Partial<DemoNotificationSettings>) => void;
  onOpenHistory: () => void;
}

export function NotificationSettingsView({
  settings,
  appointments,
  notifications,
  onUpdateSettings,
  onOpenHistory,
}: NotificationSettingsViewProps) {
  const defaultPreviewId = useMemo(() => {
    const active = appointments.find(
      (a) => a.status === "Confirmed" || a.status === "Pending"
    );
    return active?.id ?? appointments[0]?.id ?? "";
  }, [appointments]);

  const [selectedApptId, setSelectedApptId] = useState<string>(defaultPreviewId);

  const previewAppt =
    appointments.find((a) => a.id === selectedApptId) ??
    appointments[0] ?? {
      id: "SC-DEMO-SAMPLE",
      patientName: "Rahul (Demo)",
      phone: "+91 90000 00000",
      dentistId: "dentist-1",
      dentistName: "Dr. [Placeholder Name 01]",
      treatmentId: "general-consultation",
      treatmentName: "Dental Consultation",
      dateIso: new Date().toISOString().slice(0, 10),
      timeSlot: "11:30 AM",
      status: "Confirmed" as const,
      source: "Seeded Demo Record" as const,
      createdAtLabel: "Sample",
    };

  const confirmationText = buildSimulatedConfirmationMessage(previewAppt);
  const reminderText = buildSimulatedReminderMessage(
    previewAppt,
    settings.reminderLeadMinutes
  );
  const reminderCalc = calculateDemoReminderSchedule(
    previewAppt.dateIso,
    previewAppt.timeSlot,
    settings.reminderLeadMinutes,
    previewAppt.status
  );

  const scheduledCount = notifications.filter(
    (n) => n.status === "Scheduled (Demo)" || n.status === "Due (Demo)"
  ).length;
  const simulatedSentCount = notifications.filter(
    (n) => n.status === "Completed (Simulated)"
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
            Simulated Workflow • Asia/Kolkata (IST)
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            WhatsApp{" "}
            <span className="font-serif italic font-normal text-teal-600">
              Notification Settings
            </span>
          </h1>
        </div>

        <button
          type="button"
          onClick={onOpenHistory}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-navy-900 text-white text-xs sm:text-sm font-bold hover:bg-teal-700 transition-colors self-start sm:self-auto cursor-pointer"
        >
          <span>View Notification History ({notifications.length})</span>
          <ArrowRight className="w-4 h-4 text-teal-300" aria-hidden="true" />
        </button>
      </div>

      {/* Prominent Demo Label */}
      <div
        role="note"
        className="rounded-2xl bg-amber-50 border border-amber-300 p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-950"
      >
        <ShieldAlert
          className="w-5 h-5 text-amber-700 shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="space-y-1">
          <p className="font-extrabold">
            DEMO MODE – No actual WhatsApp messages are sent.
          </p>
          <p className="leading-relaxed">
            Settings below control browser-local simulated confirmation previews
            and reminder schedules calculated in <strong>Asia/Kolkata</strong>{" "}
            timezone. Live production reminders require server-side scheduled
            jobs and Meta-approved WhatsApp Business Cloud API credentials.
          </p>
        </div>
      </div>

      {/* Configuration Toggles */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* WhatsApp Confirmation Setting */}
        <section className="lg:col-span-6 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center shrink-0">
                <MessageCircle
                  className="w-5 h-5 text-teal-700"
                  aria-hidden="true"
                />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-navy-900">
                  WhatsApp Appointment Confirmation
                </h2>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  Automatically generate a simulated WhatsApp confirmation preview
                  and notification log whenever an admin approves a booking.
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={settings.whatsappConfirmationEnabled}
              aria-label="Toggle simulated WhatsApp confirmation"
              onClick={() =>
                onUpdateSettings({
                  whatsappConfirmationEnabled:
                    !settings.whatsappConfirmationEnabled,
                })
              }
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                settings.whatsappConfirmationEnabled
                  ? "bg-teal-600"
                  : "bg-slate-300"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                  settings.whatsappConfirmationEnabled
                    ? "translate-x-5"
                    : "translate-x-0"
                }`}
              />
            </button>
          </div>

          <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3.5 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-600">
              Demo Confirmation Status:
            </span>
            <span
              className={`font-extrabold px-2.5 py-0.5 rounded-full ${
                settings.whatsappConfirmationEnabled
                  ? "bg-teal-100 text-teal-800"
                  : "bg-slate-200 text-slate-700"
              }`}
            >
              {settings.whatsappConfirmationEnabled
                ? "Enabled (Simulated)"
                : "Disabled"}
            </span>
          </div>
        </section>

        {/* Reminder Timing Scheduler Setting */}
        <section className="lg:col-span-6 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center shrink-0">
                <BellRing className="w-5 h-5 text-teal-700" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-navy-900">
                  Automatic Demo Reminder Timing
                </h2>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  Select reminder lead time in <strong>Asia/Kolkata (IST)</strong>.
                  Changing this automatically updates existing scheduled demo
                  reminders cleanly.
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={settings.reminderEnabled}
              aria-label="Toggle simulated automatic reminders"
              onClick={() =>
                onUpdateSettings({
                  reminderEnabled: !settings.reminderEnabled,
                })
              }
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                settings.reminderEnabled ? "bg-teal-600" : "bg-slate-300"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                  settings.reminderEnabled ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          <div
            role="radiogroup"
            aria-label="Reminder timing before appointment"
            className="grid grid-cols-2 gap-3"
          >
            {([60, 30] as ReminderLeadMinutes[]).map((mins) => {
              const selected = settings.reminderLeadMinutes === mins;
              return (
                <button
                  key={mins}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={!settings.reminderEnabled}
                  onClick={() =>
                    onUpdateSettings({ reminderLeadMinutes: mins })
                  }
                  className={`rounded-2xl p-3 border-2 text-left transition-all cursor-pointer disabled:opacity-50 ${
                    selected
                      ? "border-teal-600 bg-teal-50/70"
                      : "border-slate-200 bg-white hover:border-teal-400"
                  }`}
                >
                  <p className="text-sm font-extrabold text-navy-900">
                    {mins} minutes before
                  </p>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Calculates IST slot − {mins}m
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Interactive Simulated Message & Schedule Preview */}
      <section className="rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
              Live Template &amp; Timezone Calculator (DEMO DATA)
            </span>
            <h2 className="text-lg font-extrabold text-navy-900">
              Confirmation &amp; Reminder Message Previews
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="preview-appt-select"
              className="text-xs font-bold text-slate-600 shrink-0"
            >
              Preview Record:
            </label>
            <select
              id="preview-appt-select"
              value={previewAppt.id}
              onChange={(e) => setSelectedApptId(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-navy-900 focus:outline-none focus:border-teal-600 max-w-[230px]"
            >
              {appointments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.id} • {a.patientName} ({a.status})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Scheduled Calculation Strip */}
        <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <span className="text-slate-500 font-medium block">
              Calculated Reminder Time (Asia/Kolkata)
            </span>
            <span className="font-bold text-navy-900 inline-flex items-center gap-1 mt-0.5">
              <Clock className="w-3.5 h-3.5 text-teal-600" aria-hidden="true" />
              {reminderCalc.scheduledLabel}
            </span>
          </div>
          <div>
            <span className="text-slate-500 font-medium block">
              Timing Offset / Remaining Window
            </span>
            <span className="font-bold text-teal-700 mt-0.5 block">
              {reminderCalc.remainingLabel}
            </span>
          </div>
          <div>
            <span className="text-slate-500 font-medium block">
              Reminder Demo Status
            </span>
            <div className="mt-0.5">
              <NotificationStatusBadge status={reminderCalc.status} />
            </div>
          </div>
        </div>

        {/* Two WhatsApp-style Message Previews */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-[#ECF7F4] border border-teal-200 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-navy-900">
                1. Confirmation Message Preview
              </span>
              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-white text-teal-800 border border-teal-200">
                Simulated WhatsApp
              </span>
            </div>
            <pre className="whitespace-pre-wrap font-sans text-xs text-slate-800 bg-white rounded-xl p-3.5 border border-teal-100 leading-relaxed">
              {confirmationText}
            </pre>
          </div>

          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-navy-900">
                2. Reminder Message Preview ({settings.reminderLeadMinutes}m)
              </span>
              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-white text-navy-900 border border-slate-200">
                Simulated Reminder
              </span>
            </div>
            <pre className="whitespace-pre-wrap font-sans text-xs text-slate-800 bg-white rounded-xl p-3.5 border border-slate-200 leading-relaxed">
              {reminderText}
            </pre>
          </div>
        </div>

        {/* Activity Snapshot */}
        <div className="rounded-2xl bg-teal-50/70 border border-teal-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start sm:items-center gap-2 text-teal-950">
            <Info className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
            <span>
              <strong>Recent Activity (Demo):</strong> {simulatedSentCount}{" "}
              simulated notifications logged &bull; {scheduledCount} reminders
              currently scheduled/due in localStorage.
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenHistory}
            className="text-xs font-extrabold text-teal-800 hover:text-navy-900 underline self-start sm:self-auto cursor-pointer"
          >
            Inspect Full Notification Log →
          </button>
        </div>
      </section>
    </div>
  );
}
