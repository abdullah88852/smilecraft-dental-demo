"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Bot,
  CalendarCheck,
  CalendarClock,
  ChevronDown,
  ChevronRight,
  CreditCard,
  FileText,
  LayoutDashboard,
  ListOrdered,
  Loader2,
  LogOut,
  Menu,
  MessageSquare,
  MoreHorizontal,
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
  const [moreOpen, setMoreOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [data, setData] = useState<AdminDashboardSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; isError?: boolean } | null>(
    null
  );

  const showToast = useCallback((msg: string, isError = false) => {
    setToast({ msg, isError });
    setTimeout(() => setToast(null), 5000);
  }, []);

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
    { key: "dentists", label: "Dentists & Schedule", icon: Stethoscope },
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
      label: "Payments & Reports",
      icon: CreditCard,
      hiddenForDentist: true,
    },
    {
      key: "whatsapp",
      label: "WhatsApp & Logs",
      icon: MessageSquare,
      hiddenForDentist: true,
    },
    { key: "queue", label: "Live Queue Desk", icon: ListOrdered },
    { key: "documents", label: "Confirmation Slips", icon: FileText },
    { key: "followups", label: "Follow-Up Schedules", icon: CalendarClock },
    {
      key: "assistant",
      label: "AI FAQ Assistant",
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
    setMobileMenuOpen(false);
  };

  const activeLabel =
    primaryNav.find((n) => n.key === activeTab)?.label ||
    visibleSecondary.find((n) => n.key === activeTab)?.label ||
    "Overview";

  const renderSidebarLinks = () => (
    <div className="space-y-4">
      <div className="space-y-1">
        {primaryNav.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => selectTab(item.key)}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? "bg-teal-50 text-teal-800 border border-teal-200/80 font-bold"
                  : "text-slate-600 hover:bg-slate-100/80 hover:text-navy-900 border border-transparent"
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? "text-teal-700" : "text-slate-400"
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badgeCount ? (
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                  {item.badgeCount}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Collapsible More Tools */}
      <div className="pt-3 border-t border-slate-200/80">
        <button
          type="button"
          onClick={() => setMoreOpen((p) => !p)}
          aria-expanded={moreOpen}
          className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-[11px] font-bold uppercase tracking-wider text-slate-500 hover:text-navy-900 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <MoreHorizontal className="w-3.5 h-3.5" />
            <span>More Tools</span>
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
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-teal-50 text-teal-800 border border-teal-200/80 font-bold"
                      : "text-slate-600 hover:bg-slate-100/80 hover:text-navy-900 border border-transparent"
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      active ? "text-teal-700" : "text-slate-400"
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50/80 text-slate-900 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 bg-white shrink-0 border-r border-slate-200">
        <div className="px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-navy-900 text-white font-extrabold text-xs flex items-center justify-center shrink-0">
              SC
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-navy-900 tracking-tight truncate">
                SmileCraft Clinic
              </p>
              <p className="text-[11px] text-teal-700 font-semibold capitalize">
                {initialStaff.role} Workspace
              </p>
            </div>
          </div>
        </div>

        <nav aria-label="Clinic Admin Navigation" className="flex-1 p-3 overflow-y-auto">
          {renderSidebarLinks()}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-2.5 bg-slate-50/50">
          <div className="min-w-0">
            <p className="text-xs font-bold text-navy-900 truncate">
              {initialStaff.fullName}
            </p>
            <p className="text-[11px] text-slate-500 truncate">{initialStaff.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((p) => !p)}
              className="lg:hidden w-9 h-9 rounded-xl border border-slate-200 flex items-center justify-center text-navy-900 hover:bg-slate-50 cursor-pointer shrink-0"
              aria-label="Toggle admin menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-extrabold text-navy-900 truncate">
                {activeLabel}
              </h1>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                SmileCraft Dental Studio • IST (Asia/Kolkata)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={fetchDashboard}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-navy-900 hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${loading ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-navy-900 hover:bg-slate-100"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">Website</span>
            </Link>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-b border-slate-200 p-3 space-y-3 shadow-sm">
            {renderSidebarLinks()}
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 text-xs font-bold text-rose-700"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-5">
          {toast && (
            <div
              role="status"
              className={`rounded-xl px-4 py-2.5 text-xs font-semibold border ${
                toast.isError
                  ? "bg-rose-50 border-rose-200 text-rose-800"
                  : "bg-teal-50 border-teal-200 text-teal-900"
              }`}
            >
              {toast.msg}
            </div>
          )}

          {loading && !data ? (
            <div className="py-16 flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-slate-600">
              <Loader2 className="w-5 h-5 animate-spin text-teal-600" />
              <span>Loading clinic dashboard...</span>
            </div>
          ) : data ? (
            <>
              {activeTab === "overview" && (
                <AdminOverviewModule
                  data={data}
                  onRefresh={fetchDashboard}
                  onNotify={showToast}
                  onJumpToAppointments={(tabKey, statusFilter) => {
                    setApptTabPreset(tabKey ?? "ALL");
                    setApptStatusPreset(statusFilter ?? "ALL");
                    setActiveTab("appointments");
                  }}
                  onOpenDentists={() => selectTab("dentists")}
                />
              )}
              {activeTab === "appointments" && (
                <AdminAppointmentsModule
                  data={data}
                  initialTab={apptTabPreset}
                  initialStatusFilter={apptStatusPreset}
                  onRefresh={fetchDashboard}
                  onNotify={showToast}
                />
              )}
              {activeTab === "patients" && <AdminPatientsModule data={data} />}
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
    </div>
  );
}
