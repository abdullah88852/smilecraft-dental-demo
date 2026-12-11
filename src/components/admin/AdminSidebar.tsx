"use client";

import { useEffect } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  ClipboardList,
  CalendarDays,
  UserRoundCheck,
  Sparkles,
  BellRing,
  History,
  Settings,
  ArrowLeft,
  X,
} from "lucide-react";

export type AdminSectionId =
  | "dashboard"
  | "appointments"
  | "calendar"
  | "dentists"
  | "treatments"
  | "notification-settings"
  | "notification-history"
  | "settings";

const SIDEBAR_ITEMS: Array<{
  id: AdminSectionId;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: "dashboard", label: "Dashboard Overview", icon: LayoutDashboard },
  { id: "appointments", label: "Appointments", icon: ClipboardList },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
  { id: "dentists", label: "Dentists", icon: UserRoundCheck },
  { id: "treatments", label: "Treatments", icon: Sparkles },
  { id: "notification-settings", label: "Notification Settings", icon: BellRing },
  { id: "notification-history", label: "Notification History", icon: History },
  { id: "settings", label: "Demo Settings", icon: Settings },
];

interface AdminSidebarProps {
  activeSection: AdminSectionId;
  pendingCount: number;
  notificationCount: number;
  mobileOpen: boolean;
  onSelectSection: (id: AdminSectionId) => void;
  onCloseMobile: () => void;
}

export function AdminSidebar({
  activeSection,
  pendingCount,
  notificationCount,
  mobileOpen,
  onSelectSection,
  onCloseMobile,
}: AdminSidebarProps) {
  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseMobile();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const navContent = (
    <div className="h-full flex flex-col justify-between bg-navy-950 text-white p-4 sm:p-5 overflow-y-auto">
      <div className="space-y-6">
        {/* Brand */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-400 to-teal-700 flex items-center justify-center text-navy-950 font-extrabold shadow-sm shrink-0">
              SC
            </div>
            <div>
              <p className="text-sm font-extrabold tracking-tight text-white">
                SmileCraft
              </p>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-teal-300">
                Demo Admin Portal
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="lg:hidden w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Demo admin navigation" className="space-y-1">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectSection(item.id);
                  onCloseMobile();
                }}
                aria-current={isActive ? "page" : undefined}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs sm:text-[13px] font-semibold transition-all cursor-pointer ${
                  isActive
                    ? "bg-teal-500 text-navy-950 shadow-sm font-bold"
                    : "text-slate-300 hover:bg-white/[0.08] hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? "text-navy-950" : "text-teal-400"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </span>

                {item.id === "appointments" && pendingCount > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                      isActive
                        ? "bg-navy-950 text-white"
                        : "bg-amber-400/20 text-amber-300"
                    }`}
                  >
                    {pendingCount}
                  </span>
                )}
                {item.id === "notification-history" && notificationCount > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                      isActive
                        ? "bg-navy-950 text-white"
                        : "bg-white/10 text-teal-300"
                    }`}
                  >
                    {notificationCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Back to Website Link + Demo Tag */}
      <div className="space-y-3 pt-5 border-t border-white/10 mt-5">
        <div className="rounded-xl bg-white/[0.05] border border-white/10 p-3 text-[11px] text-slate-300 leading-relaxed">
          <span className="font-bold text-teal-300 block">
            Frontend Portfolio Demo
          </span>
          Browser-local state only. No database or live WhatsApp API.
        </div>

        <Link
          href="/"
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-teal-300" aria-hidden="true" />
          <span>Back to Website</span>
        </Link>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Rail */}
      <aside className="hidden lg:block w-60 xl:w-64 shrink-0 border-r border-navy-900/10 min-h-screen sticky top-0 h-screen">
        {navContent}
      </aside>

      {/* Mobile Slide-Out Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-navy-950/60 backdrop-blur-sm flex"
          onClick={onCloseMobile}
        >
          <div
            className="w-72 max-w-[85vw] h-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {navContent}
          </div>
        </div>
      )}
    </>
  );
}
