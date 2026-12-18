"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Phone,
  CalendarCheck,
  ChevronDown,
  ArrowRight,
  MessageSquareText,
} from "lucide-react";
import { clinicConfig, isPhoneConfigured } from "@/config/clinicConfig";
import { TREATMENTS } from "@/data/clinicData";
import { BookAppointmentButton } from "./booking/BookAppointmentButton";
import { FaqAssistantPanel } from "./FloatingAssistant";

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
  const [mobileFaqOpen, setMobileFaqOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prefersReduced = useReducedMotion();

  const isBookingPage = pathname === "/book-appointment";
  const isTreatmentsActive = pathname.startsWith("/treatments");
  const phoneReady = isPhoneConfigured();

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setTreatmentsOpen(false);
    setMobileFaqOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (mobileOpen) {
          setMobileOpen(false);
          requestAnimationFrame(() => menuButtonRef.current?.focus());
        }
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
  }, [mobileOpen]);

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
    <>
    <header
      className={`sticky top-0 z-[70] transition-colors duration-200 ${
        isScrolled
          ? "bg-white border-b border-slate-200 shadow-sm"
          : "bg-white border-b border-slate-200/80"
      }`}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-navy-900 focus:text-white focus:text-sm focus:font-semibold"
      >
        Skip to main content
      </a>

      <nav
        aria-label="Primary Navigation"
        className="max-w-7xl mx-auto px-2.5 min-[400px]:px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-1.5 sm:gap-2"
      >
        {/* Brand Logo + Demo Website Marker */}
        <Link
          href="/"
          className="flex items-center gap-1.5 sm:gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-lg p-0.5 sm:p-1 shrink-0 min-h-[44px]"
        >
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-navy-900 flex items-center justify-center shrink-0">
            <svg
              viewBox="0 0 32 32"
              className="w-4 h-4 text-white"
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
          <div className="flex items-center gap-1 min-w-0">
            <span className="text-[14px] min-[400px]:text-base sm:text-lg font-bold tracking-tight text-navy-900 whitespace-nowrap">
              SmileCraft
            </span>
            <span className="hidden min-[355px]:inline-flex items-center px-1.5 sm:px-2 py-0.5 rounded-full bg-mint-100 text-teal-800 text-[11px] sm:text-xs font-medium shrink-0">
              <span className="sm:hidden">Demo</span>
              <span className="hidden sm:inline">Demo website</span>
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
                className={`px-2.5 xl:px-3 py-2 rounded-lg text-sm xl:text-base transition-colors whitespace-nowrap min-h-[44px] inline-flex items-center ${
                  active
                    ? "text-teal-700 font-semibold bg-mint-100"
                    : "text-navy-900 font-medium hover:bg-mint-50"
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
              className={`inline-flex items-center gap-1 px-2.5 xl:px-3 py-2 rounded-lg text-sm xl:text-base transition-colors whitespace-nowrap cursor-pointer min-h-[44px] ${
                isTreatmentsActive
                  ? "text-teal-700 font-semibold bg-mint-100"
                  : "text-navy-900 font-medium hover:bg-mint-50"
              }`}
            >
              <span>Treatments</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${
                  treatmentsOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            <AnimatePresence>
              {treatmentsOpen && (
                <motion.div
                  role="menu"
                  initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 4 }}
                  transition={{ duration: 0.16, ease: "easeOut" }}
                  className="absolute left-0 top-full mt-2 w-[25rem] rounded-2xl bg-white border border-slate-200 shadow-lg p-3 z-50"
                >
                  <div className="flex items-center justify-between px-2.5 pb-2 mb-2 border-b border-slate-100">
                    <span className="text-sm font-semibold text-navy-900">
                      Dental treatments
                    </span>
                    <Link
                      href="/treatments"
                      onClick={() => setTreatmentsOpen(false)}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-navy-900"
                    >
                      <span>View all ({TREATMENTS.length})</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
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
                          className={`px-2.5 py-2 rounded-xl text-sm transition-colors flex flex-col ${
                            activeItem
                              ? "bg-mint-100 text-teal-800 font-semibold"
                              : "text-navy-900 hover:bg-mint-50"
                          }`}
                        >
                          <span className="truncate font-medium">
                            {treatment.name}
                          </span>
                          <span className="text-xs text-slate-500">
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
                className={`px-2.5 xl:px-3 py-2 rounded-lg text-sm xl:text-base transition-colors whitespace-nowrap min-h-[44px] inline-flex items-center ${
                  active
                    ? "text-teal-700 font-semibold bg-mint-100"
                    : "text-navy-900 font-medium hover:bg-mint-50"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        {/* Action Cluster */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {phoneReady && (
            <a
              href={`tel:${clinicConfig.contact.phoneE164}`}
              aria-label={`Call ${clinicConfig.clinic.name}`}
              className="hidden 2xl:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium text-navy-900 border border-slate-200 hover:bg-mint-50 min-h-[44px]"
            >
              <Phone className="w-4 h-4 text-teal-700" aria-hidden="true" />
              <span>{clinicConfig.contact.phoneDisplay}</span>
            </a>
          )}

          <BookAppointmentButton
            className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] px-2.5 min-[400px]:px-3 sm:px-4 py-2 rounded-xl text-xs min-[400px]:text-sm sm:text-base font-semibold text-white whitespace-nowrap transition-colors cursor-pointer ${
              isBookingPage
                ? "bg-teal-700"
                : "bg-teal-700 hover:bg-navy-900"
            }`}
          >
            <CalendarCheck
              className="hidden sm:inline-block w-4 h-4 shrink-0"
              aria-hidden="true"
            />
            <span>Book appointment</span>
          </BookAppointmentButton>

          {/* Full-screen Mobile Menu Toggle (3-line morph to X) */}
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-xl border border-slate-200 text-navy-900 hover:bg-mint-50 transition-colors cursor-pointer shrink-0"
          >
            <span className="relative w-5 h-4 flex flex-col justify-between" aria-hidden="true">
              <span
                className={`block h-0.5 w-5 rounded-full bg-current origin-center ${
                  prefersReduced ? "" : "transition-all duration-200"
                } ${mobileOpen ? "translate-y-[7px] rotate-45" : ""}`}
              />
              <span
                className={`block h-0.5 w-5 rounded-full bg-current ${
                  prefersReduced ? "" : "transition-all duration-200"
                } ${mobileOpen ? "opacity-0 scale-x-0" : "opacity-100 scale-x-100"}`}
              />
              <span
                className={`block h-0.5 w-5 rounded-full bg-current origin-center ${
                  prefersReduced ? "" : "transition-all duration-200"
                } ${mobileOpen ? "-translate-y-[7px] -rotate-45" : ""}`}
              />
            </span>
          </button>
        </div>
      </nav>
    </header>

    {/* Full-Screen Mobile Menu outside sticky header stacking context */}
    <AnimatePresence>
      {mobileOpen && (
        <motion.div
          id="mobile-nav-drawer"
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, x: "100%" }}
          animate={{ opacity: 1, x: 0 }}
          exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: "100%" }}
          transition={{ duration: prefersReduced ? 0.16 : 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="lg:hidden fixed inset-x-0 top-16 bottom-0 z-[65] bg-white overflow-y-auto pb-28"
        >
            <div className="max-w-lg mx-auto px-4 py-5 space-y-5">
              <div className="rounded-xl bg-mint-50 border border-teal-200/70 px-3.5 py-2.5 text-sm text-navy-900 flex items-center justify-between gap-2">
                <span>Demo website showcase</span>
                <span className="w-2.5 h-2.5 rounded-full bg-marigold-400 shrink-0" />
              </div>

              <ul className="space-y-1">
                {TOP_LINKS.slice(0, 2).map((item, idx) => {
                  const active = isLinkActive(item.href);
                  return (
                    <motion.li
                      key={item.href}
                      initial={prefersReduced ? false : { opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.2, delay: prefersReduced ? 0 : 0.04 + idx * 0.035 }}
                    >
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center min-h-[48px] px-4 py-3 rounded-xl text-lg font-semibold transition-colors ${
                          active
                            ? "bg-mint-100 text-teal-700"
                            : "text-navy-900 hover:bg-mint-50"
                        }`}
                      >
                        {item.label}
                      </Link>
                    </motion.li>
                  );
                })}

                {/* Expandable Treatments */}
                <motion.li
                  initial={prefersReduced ? false : { opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.2, delay: prefersReduced ? 0 : 0.11 }}
                >
                  <div className="flex items-center gap-2">
                    <Link
                      href="/treatments"
                      onClick={() => setMobileOpen(false)}
                      className={`flex-1 flex items-center min-h-[48px] px-4 py-3 rounded-xl text-lg font-semibold transition-colors ${
                        isTreatmentsActive
                          ? "bg-mint-100 text-teal-700"
                          : "text-navy-900 hover:bg-mint-50"
                      }`}
                    >
                      Treatments
                    </Link>
                    <button
                      type="button"
                      onClick={() => setMobileTreatmentsOpen((v) => !v)}
                      aria-expanded={mobileTreatmentsOpen}
                      aria-label="Toggle treatments submenu"
                      className="w-12 h-12 rounded-xl border border-slate-200 flex items-center justify-center text-navy-900 hover:bg-mint-50 cursor-pointer shrink-0"
                    >
                      <ChevronDown
                        className={`w-5 h-5 transition-transform ${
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
                              className="flex items-center min-h-[44px] px-3 py-2 rounded-lg text-base text-slate-700 hover:text-navy-900 hover:bg-mint-50"
                            >
                              {treatment.name}
                            </Link>
                          </li>
                        ))}
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </motion.li>

                {TOP_LINKS.slice(2).map((item, idx) => {
                  const active = isLinkActive(item.href);
                  return (
                    <motion.li
                      key={item.href}
                      initial={prefersReduced ? false : { opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.2, delay: prefersReduced ? 0 : 0.145 + idx * 0.035 }}
                    >
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center min-h-[48px] px-4 py-3 rounded-xl text-lg font-semibold transition-colors ${
                          active
                            ? "bg-mint-100 text-teal-700"
                            : "text-navy-900 hover:bg-mint-50"
                        }`}
                      >
                        {item.label}
                      </Link>
                    </motion.li>
                  );
                })}
              </ul>

              {/* Mobile Quick Actions */}
              <div className="pt-3 border-t border-slate-200 space-y-2.5">
                <Link
                  href="/check-appointment-status"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center min-h-[48px] px-4 py-3 rounded-xl text-base font-semibold text-navy-900 bg-mint-50 border border-teal-200 hover:bg-mint-100"
                >
                  Check appointment status
                </Link>
                <BookAppointmentButton
                  onAfterTrigger={() => setMobileOpen(false)}
                  className="w-full flex items-center justify-center gap-2 min-h-[48px] px-4 py-3 rounded-xl text-base font-semibold bg-teal-700 text-white hover:bg-navy-900 cursor-pointer"
                >
                  <CalendarCheck className="w-5 h-5" aria-hidden="true" />
                  <span>Book appointment</span>
                </BookAppointmentButton>
              </div>

              {/* Embedded Mobile FAQ Helper inside Menu */}
              <div className="rounded-2xl border border-slate-200 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setMobileFaqOpen((v) => !v)}
                  aria-expanded={mobileFaqOpen}
                  className="w-full flex items-center justify-between min-h-[52px] px-4 py-3 bg-navy-900 text-white text-base font-semibold cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <MessageSquareText
                      className="w-5 h-5 text-marigold-400"
                      aria-hidden="true"
                    />
                    <span>Clinic FAQ assistant (Demo)</span>
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 transition-transform ${
                      mobileFaqOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {mobileFaqOpen && (
                  <FaqAssistantPanel
                    compact
                    onCloseParent={() => setMobileOpen(false)}
                  />
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
