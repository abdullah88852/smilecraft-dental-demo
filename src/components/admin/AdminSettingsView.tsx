"use client";

import { useState } from "react";
import { ShieldAlert, RotateCcw, CheckCircle2, MapPin, Clock, Trash2 } from "lucide-react";
import { CLINIC_INFO } from "@/data/clinicData";

interface AdminSettingsViewProps {
  onResetDemoData: () => void;
  onRequestClearDemoData: () => void;
}

export function AdminSettingsView({
  onResetDemoData,
  onRequestClearDemoData,
}: AdminSettingsViewProps) {
  const [resetDone, setResetDone] = useState(false);

  const handleReset = () => {
    onResetDemoData();
    setResetDone(true);
    setTimeout(() => setResetDone(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
          Environment & Demo Controls
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
          Demo{" "}
          <span className="font-serif italic font-normal text-teal-600">
            Settings
          </span>
        </h1>
      </div>

      {/* No Auth / Demo Mode Disclosure */}
      <div className="rounded-3xl bg-white border border-amber-200 p-6 shadow-sm space-y-3">
        <div className="flex items-center gap-2.5 text-amber-900">
          <ShieldAlert className="w-5 h-5 text-amber-600" aria-hidden="true" />
          <h2 className="text-base font-extrabold">
            No Production Authentication Enabled
          </h2>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">
          This <span className="font-mono font-bold">/demo-admin</span> portal is
          an open portfolio UI demonstration persisting fictional demo records
          only in your current browser&apos;s{" "}
          <span className="font-mono">localStorage</span> on this specific device.
          Clearing browser data or opening a different device/browser starts a
          fresh demo dataset. No database or live WhatsApp API is connected; see{" "}
          <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded font-mono">
            docs/WHATSAPP_CLOUD_API_ARCHITECTURE.md
          </code>{" "}
          for the production integration specification.
        </p>
      </div>

      {/* Studio Info Snapshot */}
      <div className="rounded-3xl bg-white border border-slate-200/90 p-6 shadow-sm space-y-4">
        <h2 className="text-base font-extrabold text-navy-900">
          Hyderabad Studio Profile (Placeholder Config)
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="rounded-2xl bg-slate-50 border border-slate-100 p-4 space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-700">
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Location</span>
            </div>
            <p className="font-bold text-navy-900">{CLINIC_INFO.name}</p>
            <p className="text-xs text-slate-600">{CLINIC_INFO.addressLine1}</p>
            <p className="text-xs text-slate-600">{CLINIC_INFO.addressLine2}</p>
          </div>

          <div className="rounded-2xl bg-slate-50 border border-slate-100 p-4 space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-700">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Demo Hours</span>
            </div>
            {CLINIC_INFO.hours.map((h) => (
              <p key={h.day} className="text-xs text-slate-700">
                <strong className="text-navy-900">{h.day}:</strong> {h.time}
              </p>
            ))}
          </div>
        </div>
      </div>

      {/* Reset & Clear Demo State */}
      <div className="rounded-3xl bg-white border border-slate-200/90 p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-extrabold text-navy-900">
              Restore Seeded Fictional Records
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Restore seeded mock appointments, dentist roster, and treatment
              statuses back to defaults in localStorage.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {resetDone && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-teal-700">
                <CheckCircle2 className="w-4 h-4" />
                Restored
              </span>
            )}
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-navy-900 text-white text-xs sm:text-sm font-bold hover:bg-teal-700 transition-colors cursor-pointer shrink-0"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Restore Sample Data</span>
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-extrabold text-navy-900">
              Clear Demo Data
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Remove all demo bookings stored in browser localStorage (with
              confirmation).
            </p>
          </div>

          <button
            type="button"
            onClick={onRequestClearDemoData}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs sm:text-sm font-bold hover:bg-rose-100 transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Clear Demo Data</span>
          </button>
        </div>
      </div>
    </div>
  );
}
