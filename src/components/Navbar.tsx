"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Menu,
  X,
  Phone,
  CalendarCheck,
  ChevronDown,
  ArrowRight,
} from "lucide-react";
import { clinicConfig, isPhoneConfigured } from "@/config/clinicConfig";
import { TREATMENTS } from "@/data/clinicData";
import { BookAppointmentButton } from "./booking/BookAppointmentButton";

const TOP_LINKS = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Our Team", href: "/team" },
  { label: "Gallery", href: "/gallery" },
  { label: "Reviews", href: "/reviews" },
  { label: "Contact", href: "/contact" },
];

export function Navbar() {
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [treatmentsOpen, setTreatmentsOpen] = useState(false);
  const [mobileTreatmentsOpen, setMobileTreatmentsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isBookingPage = pathname === "/book-appointment";
  const isTreatmentsActive = pathname.startsWith("/treatments");
  const phoneReady = isPhoneConfigured();

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setTreatmentsOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        setTreatmentsOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setTreatmentsOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, []);

  const handleDropdownEnter = () => {
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    setTreatmentsOpen(true);
  };

  const handleDropdownLeave = () => {
    closeTimeoutRef.current = setTimeout(() => {
      setTreatmentsOpen(false);
    }, 140);
  };

  const isLinkActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        isScrolled
          ? "bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-[0_6px_28px_-12px_rgba(11,31,58,0.12)]"
          : "bg-white/85 backdrop-blur-sm border-b border-slate-100"
      }`}
    >
      {/* Skip to Main Content for Keyboard Navigation */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-navy-900 focus:text-white focus:text-xs focus:font-bold focus:shadow-lg"
      >
        Skip to main content
      </a>

      <nav
        aria-label="Primary Navigation"
        className="max-w-7xl mx-auto px-3.5 sm:px-5 xl:px-8 h-14 sm:h-[4.25rem] flex items-center justify-between gap-2 xl:gap-4"
      >
        {/* Brand */}
        <Link
          href="/"
          className="flex items-center gap-2 sm:gap-2.5 group focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-xl p-1 -ml-1 shrink-0"
        >
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-navy-900 via-navy-800 to-teal-600 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform duration-300 shrink-0">
            <svg
              viewBox="0 0 32 32"
              className="w-4 h-4 sm:w-5 sm:h-5 text-white"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M11 6C8.2 6 6.5 8.5 7 12.2C7.4 15.2 8.7 19.6 9.8 24.4C10.2 26.1 12.4 26.2 13.1 24.6L14.8 20.5C15.3 19.4 16.7 19.4 17.2 20.5L18.9 24.6C19.6 26.2 21.8 26.1 22.2 24.4C23.3 19.6 24.6 15.2 25 12.2C25.5 8.5 23.8 6 21 6C18.9 6 17.6 7.1 16 7.1C14.4 7.1 13.1 6 11 6Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="leading-tight min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="block text-[13px] min-[360px]:text-sm sm:text-lg font-bold tracking-tight text-navy-900 whitespace-nowrap">
                SmileCraft
              </span>
              <span className="inline-flex items-center px-1.5 py-[1px] rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-[8px] sm:text-[9px] font-bold uppercase tracking-wider shrink-0">
                Demo
              </span>
            </div>
            <span className="hidden min-[360px]:block text-[9px] sm:text-[11px] font-medium uppercase tracking-[0.12em] text-teal-700 truncate">
              Dental Studio
            </span>
          </div>
        </Link>

        {/* Desktop Links */}
        <div className="hidden lg:flex items-center gap-0.5 xl:gap-1">
          {TOP_LINKS.slice(0, 2).map((item) => {
            const active = isLinkActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`px-1.5 xl:px-3 py-2 rounded-lg text-[12.5px] xl:text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? "bg-teal-50 text-teal-800 font-bold"
                    : "text-slate-700 hover:text-navy-900 hover:bg-teal-50/70"
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          {/* Treatments Dropdown */}
          <div
            ref={dropdownRef}
            className="relative"
            onMouseEnter={handleDropdownEnter}
            onMouseLeave={handleDropdownLeave}
          >
            <button
              type="button"
              onClick={() => setTreatmentsOpen((prev) => !prev)}
              aria-expanded={treatmentsOpen}
              aria-haspopup="menu"
              className={`inline-flex items-center gap-1 px-1.5 xl:px-3 py-2 rounded-lg text-[12.5px] xl:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                isTreatmentsActive
                  ? "bg-teal-50 text-teal-800 font-bold"
                  : "text-slate-700 hover:text-navy-900 hover:bg-teal-50/70"
              }`}
            >
              <span>Treatments</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  treatmentsOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            <AnimatePresence>
              {treatmentsOpen && (
                <motion.div
                  role="menu"
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.16, ease: "easeOut" }}
                  className="absolute left-0 top-full mt-2 w-[26rem] rounded-2xl bg-white border border-slate-200/90 shadow-[0_24px_54px_-18px_rgba(11,31,58,0.22)] p-3 z-50"
                >
                  <div className="flex items-center justify-between px-2.5 pb-2 mb-2 border-b border-slate-100">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                      Dental Care Guides
                    </span>
                    <Link
                      href="/treatments"
                      onClick={() => setTreatmentsOpen(false)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-navy-900 hover:text-teal-700"
                    >
                      <span>View All (10)</span>
                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </Link>
                  </div>

                  <div className="grid grid-cols-2 gap-1">
                    {TREATMENTS.map((treatment) => {
                      const activeItem =
                        pathname === `/treatments/${treatment.id}`;
                      return (
                        <Link
                          key={treatment.id}
                          role="menuitem"
                          href={`/treatments/${treatment.id}`}
                          onClick={() => setTreatmentsOpen(false)}
                          className={`px-2.5 py-2 rounded-xl text-xs font-semibold transition-colors flex flex-col ${
                            activeItem
                              ? "bg-teal-50 text-teal-800"
                              : "text-navy-900 hover:bg-slate-50 hover:text-teal-700"
                          }`}
                        >
                          <span className="truncate">{treatment.name}</span>
                          <span className="text-[10px] font-medium text-slate-500">
                            {treatment.category}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {TOP_LINKS.slice(2).map((item) => {
            const active = isLinkActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`px-1.5 xl:px-3 py-2 rounded-lg text-[12.5px] xl:text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? "bg-teal-50 text-teal-800 font-bold"
                    : "text-slate-700 hover:text-navy-900 hover:bg-teal-50/70"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        {/* Primary Navbar CTA (Desktop, Tablet & Mobile) + Menu Button */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <Link
            href="/check-appointment-status"
            aria-label="Check Appointment Status"
            className={`hidden md:inline-flex items-center px-2 xl:px-3 py-1.5 xl:py-2 rounded-xl text-[11px] xl:text-xs font-bold border transition-colors whitespace-nowrap ${
              pathname === "/check-appointment-status"
                ? "bg-teal-50 border-teal-300 text-teal-800"
                : "border-slate-200 text-navy-900 hover:border-teal-500/60 hover:bg-teal-50/50"
            }`}
          >
            <span className="xl:hidden">Check Status</span>
            <span className="hidden xl:inline">Check Appointment Status</span>
          </Link>
          {phoneReady && (
            <a
              href={`tel:${clinicConfig.contact.phoneE164}`}
              aria-label={`Call ${clinicConfig.clinic.name} at ${clinicConfig.contact.phoneDisplay}`}
              className="hidden xl:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-navy-900 border border-slate-200 hover:border-teal-500/60 hover:bg-teal-50/50 transition-all whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5 text-teal-600" aria-hidden="true" />
              <span>{clinicConfig.contact.phoneDisplay}</span>
            </a>
          )}
          <BookAppointmentButton
            className={`inline-flex items-center gap-1.5 px-2.5 min-[430px]:px-3.5 lg:px-3 xl:px-4 py-1.5 sm:py-2 xl:py-2.5 rounded-xl text-[11px] min-[430px]:text-xs xl:text-sm font-bold text-white whitespace-nowrap shadow-[0_8px_20px_-6px_rgba(13,148,136,0.45)] hover:shadow-[0_12px_24px_-6px_rgba(13,148,136,0.55)] hover:-translate-y-0.5 active:scale-[0.98] transition-all cursor-pointer ${
              isBookingPage
                ? "bg-teal-700 ring-2 ring-teal-500/30"
                : "bg-navy-900 hover:bg-teal-700"
            }`}
          >
            <CalendarCheck
              className="hidden min-[430px]:inline-block w-3.5 h-3.5 sm:w-4 sm:h-4 text-teal-300 shrink-0"
              aria-hidden="true"
            />
            <span>Book Appointment</span>
          </BookAppointmentButton>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl border border-slate-200 text-navy-900 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </nav>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-nav-drawer"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: "easeOut" }}
            className="lg:hidden overflow-hidden bg-white border-t border-slate-100 shadow-lg max-h-[82vh] overflow-y-auto"
          >
            <div className="max-w-7xl mx-auto px-3.5 py-4 space-y-2">
              <ul className="space-y-1">
                {TOP_LINKS.slice(0, 2).map((item) => {
                  const active = isLinkActive(item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`block px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                          active
                            ? "bg-teal-50 text-teal-800 font-bold"
                            : "text-slate-700 hover:text-navy-900 hover:bg-teal-50"
                        }`}
                      >
                        {item.label}
                      </Link>
                    </li>
                  );
                })}

                {/* Mobile Expandable Treatments Accordion */}
                <li>
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href="/treatments"
                      onClick={() => setMobileOpen(false)}
                      className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                        isTreatmentsActive
                          ? "bg-teal-50 text-teal-800 font-bold"
                          : "text-slate-700 hover:text-navy-900 hover:bg-teal-50"
                      }`}
                    >
                      Treatments
                    </Link>
                    <button
                      type="button"
                      onClick={() => setMobileTreatmentsOpen((v) => !v)}
                      aria-expanded={mobileTreatmentsOpen}
                      aria-label="Toggle treatments submenu"
                      className="w-10 h-10 rounded-xl border border-slate-200 flex items-center justify-center text-navy-900 hover:bg-slate-50 cursor-pointer"
                    >
                      <ChevronDown
                        className={`w-4 h-4 transition-transform ${
                          mobileTreatmentsOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </div>

                  <AnimatePresence initial={false}>
                    {mobileTreatmentsOpen && (
                      <motion.ul
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden pl-4 pr-1 pt-1 pb-2 space-y-1"
                      >
                        {TREATMENTS.map((treatment) => (
                          <li key={treatment.id}>
                            <Link
                              href={`/treatments/${treatment.id}`}
                              onClick={() => setMobileOpen(false)}
                              className="block px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:text-navy-900 hover:bg-slate-50"
                            >
                              {treatment.name}
                            </Link>
                          </li>
                        ))}
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </li>

                {TOP_LINKS.slice(2).map((item) => {
                  const active = isLinkActive(item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`block px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                          active
                            ? "bg-teal-50 text-teal-800 font-bold"
                            : "text-slate-700 hover:text-navy-900 hover:bg-teal-50"
                        }`}
                      >
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>

              <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <Link
                  href="/check-appointment-status"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold text-navy-900 bg-teal-50/70 border border-teal-200 hover:bg-teal-100"
                >
                  <span>Check Appointment Status</span>
                </Link>
                <BookAppointmentButton
                  onAfterTrigger={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold bg-navy-900 text-white hover:bg-teal-700 cursor-pointer"
                >
                  <CalendarCheck
                    className="w-4 h-4 text-teal-300"
                    aria-hidden="true"
                  />
                  <span>Book Appointment</span>
                </BookAppointmentButton>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
