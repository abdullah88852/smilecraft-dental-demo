"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Bot,
  Calendar,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CreditCard,
  FileText,
  LayoutDashboard,
  ListOrdered,
  Loader2,
  LogOut,
  MessageSquare,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RefreshCw,
  Settings,
  Stethoscope,
  Users,
  X,
} from "lucide-react";
import type {
  AdminDashboardSnapshot,
  AdminModuleKey,
  StaffProfile,
} from "./adminTypes";
import {
  AdminAppointmentsModule,
  AdminOverviewModule,
  type AppointmentsTabKey,
} from "./AdminOverviewAndAppointments";
import {
  AdminDentistsModule,
  AdminDocumentsModule,
  AdminFollowUpsModule,
  AdminPatientsModule,
  AdminQueueModule,
  AdminSettingsModule,
  AdminWhatsAppModule,
} from "./AdminOperationsModules";
import { AdminPaymentsModule } from "./AdminPaymentsModule";
import { AdminAssistantModule } from "./AdminAssistantModule";
import { WalkInModal } from "./WalkInModal";

const SECONDARY_KEYS: AdminModuleKey[] = [
  "payments",
  "whatsapp",
  "queue",
  "documents",
  "followups",
  "assistant",
];

export function ClinicAdminDashboard({
  initialStaff,
}: {
  initialStaff: StaffProfile;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminModuleKey>("overview");
  const [apptTabPreset, setApptTabPreset] = useState<AppointmentsTabKey>("PENDING");
  const [apptStatusPreset, setApptStatusPreset] = useState("ALL");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [data, setData] = useState<AdminDashboardSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; isError?: boolean } | null>(null);

  const canCreateWalkIn = ["owner", "administrator", "receptionist"].includes(
    initialStaff.role
  );

  const showToast = useCallback((msg: string, isError = false) => {
    setToast({ msg, isError });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5500);
    return () => clearTimeout(timer);
  }, [toast]);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/dashboard", { cache: "no-store" });
      if (res.status === 401 || res.status === 403) {
        router.replace("/admin/login");
        return;
      }
      const payload = await res.json();
      if (!res.ok) {
        showToast(payload.error || "Failed to load clinic dashboard.", true);
        return;
      }
      setData(payload);
    } catch {
      showToast("Network error loading dashboard.", true);
    } finally {
      setLoading(false);
    }
  }, [router, showToast]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  };

  const primaryNav: Array<{
    key: AdminModuleKey;
    label: string;
    icon: typeof LayoutDashboard;
    badgeCount?: number;
  }> = [
    { key: "overview", label: "Overview", icon: LayoutDashboard },
    {
      key: "appointments",
      label: "Appointments",
      icon: CalendarCheck,
      badgeCount: data?.stats.pending || undefined,
    },
    { key: "dentists", label: "Dentists & schedule", icon: Stethoscope },
    { key: "patients", label: "Patients", icon: Users },
    { key: "settings", label: "Settings", icon: Settings },
  ];

  const secondaryNav: Array<{
    key: AdminModuleKey;
    label: string;
    icon: typeof LayoutDashboard;
    hiddenForDentist?: boolean;
  }> = [
    {
      key: "payments",
      label: "Payments & reports",
      icon: CreditCard,
      hiddenForDentist: true,
    },
    {
      key: "whatsapp",
      label: "WhatsApp logs",
      icon: MessageSquare,
      hiddenForDentist: true,
    },
    { key: "queue", label: "Queue desk", icon: ListOrdered },
    { key: "documents", label: "Confirmation slips", icon: FileText },
    { key: "followups", label: "Follow-ups", icon: CalendarClock },
    {
      key: "assistant",
      label: "AI FAQ assistant",
      icon: Bot,
      hiddenForDentist: true,
    },
  ];

  const visibleSecondary = secondaryNav.filter(
    (n) => !(initialStaff.role === "dentist" && n.hiddenForDentist)
  );

  const selectTab = (key: AdminModuleKey) => {
    setActiveTab(key);
    if (SECONDARY_KEYS.includes(key)) {
      setMoreOpen(true);
    }
    setMobileMoreOpen(false);
  };

  const activeLabel =
    primaryNav.find((n) => n.key === activeTab)?.label ||
    visibleSecondary.find((n) => n.key === activeTab)?.label ||
    "Overview";

  const isMobileMoreTab =
    activeTab === "patients" ||
    activeTab === "settings" ||
    SECONDARY_KEYS.includes(activeTab);

  return (
    <div className="min-h-screen bg-slate-50 text-navy-900 flex flex-col lg:flex-row">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col bg-white shrink-0 border-r border-slate-200 transition-all duration-200 ${
          sidebarCollapsed ? "lg:w-[76px]" : "lg:w-64"
        }`}
      >
        <div className="px-3.5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2 min-h-[64px]">
          <div className={`flex items-center gap-2.5 min-w-0 ${sidebarCollapsed ? "justify-center w-full" : ""}`}>
            <div
              className="w-9 h-9 rounded-xl bg-navy-900 text-white font-semibold text-xs flex items-center justify-center shrink-0"
              title="SmileCraft Dental Studio"
            >
              SC
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="text-sm font-bold text-navy-900 tracking-tight truncate">
                  SmileCraft
                </p>
                <p className="text-xs text-teal-700 font-medium capitalize truncate">
                  {initialStaff.role} workspace
                </p>
              </div>
            )}
          </div>
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="w-8 h-8 rounded-lg text-slate-500 hover:text-navy-900 hover:bg-slate-100 flex items-center justify-center transition-colors duration-150 cursor-pointer shrink-0"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {sidebarCollapsed && (
          <div className="px-2 pt-2.5 flex justify-center">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="w-10 h-10 rounded-xl text-slate-600 hover:text-navy-900 hover:bg-mint-50 flex items-center justify-center transition-colors duration-150 cursor-pointer"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        <nav aria-label="Clinic admin navigation" className="flex-1 p-2.5 overflow-y-auto space-y-4">
          <div className="space-y-1">
            {primaryNav.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => selectTab(item.key)}
                  title={sidebarCollapsed ? item.label : undefined}
                  aria-label={item.label}
                  className={`w-full min-h-[42px] flex items-center ${
                    sidebarCollapsed ? "justify-center px-2" : "justify-between px-3"
                  } gap-2 rounded-xl text-xs font-medium transition-colors duration-150 cursor-pointer border ${
                    active
                      ? "bg-mint-100 text-navy-900 border-teal-200 font-semibold"
                      : "text-slate-600 hover:bg-slate-100/80 hover:text-navy-900 border-transparent"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? "text-teal-700" : "text-slate-500"
                      }`}
                    />
                    {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!sidebarCollapsed && item.badgeCount ? (
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-semibold">
                      {item.badgeCount}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-200">
            {!sidebarCollapsed ? (
              <>
                <button
                  type="button"
                  onClick={() => setMoreOpen((p) => !p)}
                  aria-expanded={moreOpen}
                  className="w-full min-h-[38px] flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-navy-900 hover:bg-slate-50 transition-colors duration-150 cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <MoreHorizontal className="w-4 h-4 text-slate-400" />
                    <span>More tools</span>
                  </span>
                  {moreOpen ? (
                    <ChevronDown className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5" />
                  )}
                </button>

                {moreOpen && (
                  <div className="mt-1 space-y-1 pl-1">
                    {visibleSecondary.map((item) => {
                      const Icon = item.icon;
                      const active = activeTab === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => selectTab(item.key)}
                          className={`w-full min-h-[38px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors duration-150 cursor-pointer border ${
                            active
                              ? "bg-mint-100 text-navy-900 border-teal-200 font-semibold"
                              : "text-slate-600 hover:bg-slate-100/80 hover:text-navy-900 border-transparent"
                          }`}
                        >
                          <Icon
                            className={`w-3.5 h-3.5 shrink-0 ${
                              active ? "text-teal-700" : "text-slate-500"
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-1">
                {visibleSecondary.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => selectTab(item.key)}
                      title={item.label}
                      aria-label={item.label}
                      className={`w-full min-h-[38px] flex items-center justify-center px-2 rounded-xl text-xs transition-colors duration-150 cursor-pointer border ${
                        active
                          ? "bg-mint-100 text-navy-900 border-teal-200"
                          : "text-slate-500 hover:bg-slate-100 hover:text-navy-900 border-transparent"
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${active ? "text-teal-700" : "text-slate-500"}`} />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </nav>

        <div className="p-3 border-t border-slate-200 space-y-2.5 bg-mint-50/40">
          {!sidebarCollapsed && (
            <div className="min-w-0 px-1">
              <p className="text-xs font-semibold text-navy-900 truncate">
                {initialStaff.fullName}
              </p>
              <p className="text-[11px] text-slate-500 truncate">{initialStaff.email}</p>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            title={sidebarCollapsed ? "Sign out" : undefined}
            aria-label="Sign out"
            className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-xs font-medium text-slate-700 transition-colors duration-150 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            {!sidebarCollapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="lg:hidden w-8 h-8 rounded-lg bg-navy-900 text-white font-semibold text-xs flex items-center justify-center shrink-0">
              SC
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-navy-900 truncate">
                {activeLabel}
              </h1>
              <p className="text-[11px] text-slate-500 hidden sm:block truncate">
                SmileCraft Dental Studio · {initialStaff.fullName} ({initialStaff.role}) · IST
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {canCreateWalkIn && data && (
              <button
                type="button"
                onClick={() => setWalkInOpen(true)}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 sm:px-3.5 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 transition-colors duration-150 cursor-pointer"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">New walk-in appointment</span>
                <span className="sm:hidden">Walk-in</span>
              </button>
            )}
            <button
              type="button"
              onClick={fetchDashboard}
              disabled={loading}
              aria-label="Refresh dashboard data"
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-navy-900 hover:bg-slate-50 transition-colors duration-150 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${loading ? "animate-spin" : ""}`} />
              <span className="hidden md:inline">Refresh</span>
            </button>
            <Link
              href="/"
              className="hidden sm:inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl border border-slate-200 bg-mint-50/70 text-xs font-medium text-navy-900 hover:bg-mint-100 transition-colors duration-150"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-teal-700" />
              <span className="hidden md:inline">Public site</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 pt-4 pb-24 sm:px-6 sm:pt-6 lg:pb-8 max-w-6xl w-full mx-auto space-y-5">
          {toast && (
            <div
              role="status"
              className={`rounded-xl px-4 py-3 text-xs font-medium border flex items-center justify-between gap-3 transition-opacity duration-200 ${
                toast.isError
                  ? "bg-rose-50 border-rose-200 text-rose-800"
                  : "bg-mint-100 border-teal-200 text-navy-900"
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                {!toast.isError && <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" />}
                <span>{toast.msg}</span>
              </span>
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label="Dismiss notification"
                className="p-1 rounded-lg hover:bg-black/5 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {loading && !data ? (
            <div className="py-20 flex flex-col items-center justify-center gap-2.5 text-xs sm:text-sm font-medium text-slate-600">
              <Loader2 className="w-6 h-6 animate-spin text-teal-700" />
              <span>Loading clinic workspace...</span>
            </div>
          ) : data ? (
            <>
              {activeTab === "overview" && (
                <AdminOverviewModule
                  data={data}
                  onRefresh={fetchDashboard}
                  onNotify={showToast}
                  onOpenWalkIn={canCreateWalkIn ? () => setWalkInOpen(true) : undefined}
                  onJumpToAppointments={(tabKey, statusFilter) => {
                    setApptTabPreset(tabKey ?? "ALL");
                    setApptStatusPreset(statusFilter ?? "ALL");
                    setActiveTab("appointments");
                  }}
                />
              )}
              {activeTab === "appointments" && (
                <AdminAppointmentsModule
                  data={data}
                  initialTab={apptTabPreset}
                  initialStatusFilter={apptStatusPreset}
                  onRefresh={fetchDashboard}
                  onNotify={showToast}
                  onOpenWalkIn={canCreateWalkIn ? () => setWalkInOpen(true) : undefined}
                />
              )}
              {activeTab === "patients" && (
                <AdminPatientsModule
                  data={data}
                  onRefresh={fetchDashboard}
                  onNotify={showToast}
                />
              )}
              {activeTab === "dentists" && (
                <AdminDentistsModule
                  data={data}
                  onRefresh={fetchDashboard}
                  onNotify={showToast}
                />
              )}
              {activeTab === "queue" && (
                <AdminQueueModule
                  data={data}
                  onRefresh={fetchDashboard}
                  onNotify={showToast}
                />
              )}
              {activeTab === "documents" && (
                <AdminDocumentsModule
                  data={data}
                  onRefresh={fetchDashboard}
                  onNotify={showToast}
                />
              )}
              {activeTab === "whatsapp" && (
                <AdminWhatsAppModule
                  data={data}
                  onRefresh={fetchDashboard}
                  onNotify={showToast}
                />
              )}
              {activeTab === "followups" && (
                <AdminFollowUpsModule
                  data={data}
                  onRefresh={fetchDashboard}
                  onNotify={showToast}
                />
              )}
              {activeTab === "assistant" && (
                <AdminAssistantModule
                  data={data}
                  onRefresh={fetchDashboard}
                  onNotify={showToast}
                />
              )}
              {activeTab === "payments" && (
                <AdminPaymentsModule
                  data={data}
                  onRefresh={fetchDashboard}
                  onNotify={showToast}
                />
              )}
              {activeTab === "settings" && (
                <AdminSettingsModule
                  data={data}
                  onRefresh={fetchDashboard}
                  onNotify={showToast}
                />
              )}
            </>
          ) : null}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile admin navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 px-1.5 py-1.5 grid grid-cols-4 gap-1 shadow-[0_-2px_10px_rgba(11,31,58,0.06)]"
      >
        <button
          type="button"
          onClick={() => selectTab("overview")}
          className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors duration-150 cursor-pointer ${
            activeTab === "overview"
              ? "bg-mint-100 text-teal-800 font-semibold"
              : "text-slate-600"
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>Overview</span>
        </button>

        <button
          type="button"
          onClick={() => selectTab("appointments")}
          className={`relative min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors duration-150 cursor-pointer ${
            activeTab === "appointments"
              ? "bg-mint-100 text-teal-800 font-semibold"
              : "text-slate-600"
          }`}
        >
          <CalendarCheck className="w-4 h-4" />
          <span>Appointments</span>
          {data?.stats.pending ? (
            <span className="absolute top-1 right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center">
              {data.stats.pending}
            </span>
          ) : null}
        </button>

        <button
          type="button"
          onClick={() => selectTab("dentists")}
          className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors duration-150 cursor-pointer ${
            activeTab === "dentists"
              ? "bg-mint-100 text-teal-800 font-semibold"
              : "text-slate-600"
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Schedule</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileMoreOpen(true)}
          aria-expanded={mobileMoreOpen}
          className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors duration-150 cursor-pointer ${
            mobileMoreOpen || isMobileMoreTab
              ? "bg-mint-100 text-teal-800 font-semibold"
              : "text-slate-600"
          }`}
        >
          <MoreHorizontal className="w-4 h-4" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile "More" Bottom Sheet */}
      {mobileMoreOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-navy-950/45 flex items-end"
          role="dialog"
          aria-modal="true"
          aria-label="More clinic tools"
        >
          <div className="bg-white w-full rounded-t-2xl border-t border-slate-200 max-h-[82vh] flex flex-col">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-navy-900">More clinic tools</p>
                <p className="text-[11px] text-slate-500 capitalize">
                  {initialStaff.fullName} · {initialStaff.role}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                aria-label="Close menu"
                className="w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto p-4 space-y-4">
              <div className="grid grid-cols-2 gap-2">
                {[
                  { key: "patients" as AdminModuleKey, label: "Patients", icon: Users },
                  { key: "settings" as AdminModuleKey, label: "Settings", icon: Settings },
                  ...visibleSecondary,
                ].map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => selectTab(item.key)}
                      className={`min-h-[48px] flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left text-xs font-medium transition-colors duration-150 cursor-pointer ${
                        active
                          ? "bg-mint-100 border-teal-300 text-navy-900 font-semibold"
                          : "bg-slate-50/70 border-slate-200 text-navy-900"
                      }`}
                    >
                      <Icon className="w-4 h-4 text-teal-700 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-slate-200 grid grid-cols-2 gap-2">
                <Link
                  href="/"
                  onClick={() => setMobileMoreOpen(false)}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-navy-900"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Public site</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 rounded-xl border border-rose-200 bg-rose-50 text-xs font-medium text-rose-700 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {data && walkInOpen && (
        <WalkInModal
          open={walkInOpen}
          data={data}
          onClose={() => setWalkInOpen(false)}
          onRefresh={fetchDashboard}
          onNotify={showToast}
        />
      )}
    </div>
  );
}
