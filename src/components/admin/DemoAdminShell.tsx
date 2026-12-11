"use client";

import { useState } from "react";
import Link from "next/link";
import { MotionConfig, motion, AnimatePresence } from "framer-motion";
import { Menu, ShieldAlert, ExternalLink, Trash2, X, AlertTriangle } from "lucide-react";
import { useDemoClinic } from "@/context/DemoClinicContext";
import type { AdminAppointment } from "@/data/adminMockData";
import {
  AdminSidebar,
  type AdminSectionId,
} from "./AdminSidebar";
import { DashboardOverview } from "./DashboardOverview";
import { AppointmentsTable } from "./AppointmentsTable";
import { AdminCalendarView } from "./AdminCalendarView";
import { DentistManagement } from "./DentistManagement";
import { TreatmentsManagement } from "./TreatmentsManagement";
import { NotificationSettingsView } from "./NotificationSettingsView";
import { NotificationHistoryView } from "./NotificationHistoryView";
import { AdminSettingsView } from "./AdminSettingsView";
import {
  ViewAppointmentModal,
  RescheduleAppointmentModal,
} from "./AppointmentModals";
import { MessageCircle } from "lucide-react";

export function DemoAdminShell() {
  const {
    appointments,
    dentists,
    treatments,
    notifications,
    notificationSettings,
    lastSimulatedPreview,
    dismissSimulatedPreview,
    todayIso,
    storageRecoveryNotice,
    dismissStorageNotice,
    updateAppointmentStatus,
    rescheduleAppointment,
    addDentist,
    updateDentist,
    toggleTreatmentActive,
    updateNotificationSettings,
    clearDemoData,
    resetDemoData,
  } = useDemoClinic();

  const [activeSection, setActiveSection] =
    useState<AdminSectionId>("dashboard");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [viewingAppt, setViewingAppt] = useState<AdminAppointment | null>(null);
  const [reschedulingAppt, setReschedulingAppt] =
    useState<AdminAppointment | null>(null);
  const [clearModalOpen, setClearModalOpen] = useState(false);

  const pendingCount = appointments.filter(
    (a) => a.status === "Pending"
  ).length;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-slate-50 text-navy-900 flex">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-navy-900 focus:text-white focus:text-xs focus:font-bold focus:shadow-lg"
        >
          Skip to main content
        </a>
        <AdminSidebar
          activeSection={activeSection}
          pendingCount={pendingCount}
          notificationCount={notifications.length}
          mobileOpen={mobileSidebarOpen}
          onSelectSection={setActiveSection}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        <div className="flex-1 min-w-0 flex flex-col">
          {/* Persistent Demo Mode Banner */}
          <div
            role="note"
            className="bg-navy-950 text-white px-4 py-2 text-center text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-2 border-b border-white/10"
          >
            <ShieldAlert
              className="w-4 h-4 text-teal-400 shrink-0"
              aria-hidden="true"
            />
            <span>
              DEMO MODE – All records are fictional. No real patient information
              is stored or transmitted.
            </span>
          </div>

          {/* Top Bar */}
          <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-3.5 sm:px-6 lg:px-8 min-h-[3.5rem] sm:min-h-[4rem] py-2 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                aria-label="Open admin menu"
                className="lg:hidden w-9 h-9 rounded-xl border border-slate-200 flex items-center justify-center text-navy-900 hover:bg-slate-50 cursor-pointer shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <p className="hidden sm:block text-[11px] font-bold uppercase tracking-wider text-teal-700 truncate">
                  SmileCraft Dental Studio • Hyderabad
                </p>
                <p className="text-sm sm:text-base font-extrabold text-navy-900 capitalize truncate">
                  {activeSection.replace("-", " ")}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setClearModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold hover:bg-rose-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Clear Demo Data</span>
                <span className="sm:hidden">Clear</span>
              </button>

              <Link
                href="/book-appointment"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-teal-50 text-teal-800 border border-teal-200 text-xs font-bold hover:bg-teal-100 transition-colors whitespace-nowrap shrink-0"
              >
                <span className="hidden sm:inline">Public Booking Demo</span>
                <span className="sm:hidden">Book</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </header>

          {/* Main Workspace */}
          <main
            id="main-content"
            className="flex-1 p-3.5 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-4 sm:space-y-5"
          >
            {storageRecoveryNotice && (
              <div
                role="status"
                className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-center justify-between gap-3 text-xs font-semibold text-amber-950"
              >
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>{storageRecoveryNotice}</span>
                </div>
                <button
                  type="button"
                  onClick={dismissStorageNotice}
                  aria-label="Dismiss storage recovery notice"
                  className="p-1 rounded-lg hover:bg-amber-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
            {lastSimulatedPreview && (
              <div
                role="status"
                className="rounded-2xl sm:rounded-3xl bg-[#ECF7F4] border border-teal-300 p-4 sm:p-5 shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-navy-900">
                    <MessageCircle
                      className="w-4 h-4 text-teal-700 shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      Simulated WhatsApp Confirmation Preview ({lastSimulatedPreview.bookingRef})
                    </span>
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-white text-teal-800 border border-teal-200">
                      DEMO MODE — Not Sent
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveSection("notification-history")}
                      className="text-xs font-bold text-teal-800 hover:text-navy-900 underline cursor-pointer"
                    >
                      Open Notification History →
                    </button>
                    <button
                      type="button"
                      onClick={dismissSimulatedPreview}
                      aria-label="Dismiss simulated preview"
                      className="p-1 rounded-lg hover:bg-teal-100 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <pre className="whitespace-pre-wrap font-sans text-xs text-slate-800 bg-white rounded-xl p-3.5 border border-teal-200/80 leading-relaxed">
                  {lastSimulatedPreview.messagePreview}
                </pre>
              </div>
            )}

            <AnimatePresence mode="wait">
              <motion.div
                key={activeSection}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
              >
                {activeSection === "dashboard" && (
                  <DashboardOverview
                    appointments={appointments}
                    dentists={dentists}
                    treatments={treatments}
                    todayIso={todayIso}
                    onOpenSection={(sec) => setActiveSection(sec)}
                    onViewAppointment={setViewingAppt}
                    onUpdateStatus={updateAppointmentStatus}
                  />
                )}

                {activeSection === "appointments" && (
                  <AppointmentsTable
                    appointments={appointments}
                    dentists={dentists}
                    todayIso={todayIso}
                    onView={setViewingAppt}
                    onUpdateStatus={updateAppointmentStatus}
                    onReschedule={setReschedulingAppt}
                    onRestoreSampleData={resetDemoData}
                  />
                )}

                {activeSection === "calendar" && (
                  <AdminCalendarView
                    appointments={appointments}
                    dentists={dentists}
                    todayIso={todayIso}
                    onViewAppointment={setViewingAppt}
                  />
                )}

                {activeSection === "dentists" && (
                  <DentistManagement
                    dentists={dentists}
                    onAddDentist={addDentist}
                    onUpdateDentist={updateDentist}
                  />
                )}

                {activeSection === "treatments" && (
                  <TreatmentsManagement
                    treatments={treatments}
                    appointments={appointments}
                    onToggleActive={toggleTreatmentActive}
                  />
                )}

                {activeSection === "notification-settings" && (
                  <NotificationSettingsView
                    settings={notificationSettings}
                    appointments={appointments}
                    notifications={notifications}
                    onUpdateSettings={updateNotificationSettings}
                    onOpenHistory={() =>
                      setActiveSection("notification-history")
                    }
                  />
                )}

                {activeSection === "notification-history" && (
                  <NotificationHistoryView notifications={notifications} />
                )}

                {activeSection === "settings" && (
                  <AdminSettingsView
                    onResetDemoData={resetDemoData}
                    onRequestClearDemoData={() => setClearModalOpen(true)}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        {/* Shared View & Reschedule Modals */}
        <ViewAppointmentModal
          appointment={viewingAppt}
          onClose={() => setViewingAppt(null)}
          onUpdateStatus={updateAppointmentStatus}
          onOpenReschedule={(appt) => setReschedulingAppt(appt)}
        />

        <RescheduleAppointmentModal
          appointment={reschedulingAppt}
          dentists={dentists}
          onClose={() => setReschedulingAppt(null)}
          onSave={rescheduleAppointment}
        />

        {/* Clear Demo Data Confirmation Modal */}
        <AnimatePresence>
          {clearModalOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-sm flex items-center justify-center p-4"
              onClick={() => setClearModalOpen(false)}
            >
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="clear-demo-title"
                initial={{ opacity: 0, scale: 0.95, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 12 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md rounded-3xl bg-white border border-slate-200 p-6 shadow-2xl space-y-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0">
                      <AlertTriangle
                        className="w-5 h-5 text-rose-600"
                        aria-hidden="true"
                      />
                    </div>
                    <div>
                      <h3
                        id="clear-demo-title"
                        className="text-lg font-extrabold text-navy-900"
                      >
                        Clear All Demo Data?
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                        This removes all fictional demo appointment records from
                        your browser&apos;s <span className="font-mono">localStorage</span>.
                        You can restore sample records anytime from Appointments
                        or Settings.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setClearModalOpen(false)}
                    aria-label="Close confirmation dialog"
                    className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setClearModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      clearDemoData();
                      setClearModalOpen(false);
                    }}
                    className="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-bold hover:bg-rose-700 cursor-pointer"
                  >
                    Yes, Clear Demo Data
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
