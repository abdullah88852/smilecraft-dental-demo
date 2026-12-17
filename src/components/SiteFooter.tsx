"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarCheck, ChevronDown, Clock, MapPin } from "lucide-react";
import {
  clinicConfig,
  isAddressConfigured,
  isEmailConfigured,
  isPhoneConfigured,
} from "@/config/clinicConfig";
import { TREATMENTS } from "@/data/clinicData";
import { BookAppointmentButton } from "./booking/BookAppointmentButton";

export function SiteFooter() {
  const [openGroup, setOpenGroup] = useState<"links" | "treatments" | "contact" | null>(
    null
  );
  const phoneReady = isPhoneConfigured();
  const emailReady = isEmailConfigured();
  const addressReady = isAddressConfigured();

  const toggleGroup = (id: "links" | "treatments" | "contact") => {
    setOpenGroup((prev) => (prev === id ? null : id));
  };

  return (
    <footer className="bg-navy-900 text-slate-200 pt-10 sm:pt-14 pb-24 md:pb-12 border-t border-navy-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-10 pb-8 border-b border-white/15">
          {/* Brand & Demo Website Notice */}
          <div className="md:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-700 text-white font-bold flex items-center justify-center text-base shrink-0">
                SC
              </div>
              <div>
                <p className="text-lg font-bold text-white">
                  {clinicConfig.clinic.name}
                </p>
                <p className="text-sm text-slate-300">
                  {clinicConfig.clinic.city}, {clinicConfig.clinic.region}
                </p>
              </div>
            </div>

            <p className="text-base text-slate-300 leading-relaxed">
              Demo website showcasing calm dental consultations in Hyderabad. Sample
              contact details and demo profiles only.
            </p>

            <BookAppointmentButton className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-700 text-white text-base font-semibold hover:bg-white hover:text-navy-900 transition-colors cursor-pointer">
              <CalendarCheck className="w-4 h-4" aria-hidden="true" />
              <span>Book appointment</span>
            </BookAppointmentButton>
          </div>

          {/* Collapsible Link Group: Clinic Pages */}
          <div className="md:col-span-3 border-t border-white/10 pt-3 md:border-t-0 md:pt-0">
            <button
              type="button"
              onClick={() => toggleGroup("links")}
              aria-expanded={openGroup === "links"}
              className="md:hidden w-full min-h-[44px] flex items-center justify-between text-left text-base font-semibold text-white cursor-pointer"
            >
              <span>Clinic pages</span>
              <ChevronDown
                className={`w-5 h-5 transition-transform ${
                  openGroup === "links" ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>
            <p className="hidden md:block text-sm font-semibold text-white mb-3">
              Clinic pages
            </p>

            <ul
              className={`mt-2 md:mt-0 space-y-1.5 text-base text-slate-300 ${
                openGroup === "links" ? "block" : "hidden md:block"
              }`}
            >
              <li>
                <Link href="/" className="inline-flex items-center min-h-[36px] hover:text-white">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/about" className="inline-flex items-center min-h-[36px] hover:text-white">
                  About us
                </Link>
              </li>
              <li>
                <Link href="/treatments" className="inline-flex items-center min-h-[36px] hover:text-white">
                  Treatments
                </Link>
              </li>
              <li>
                <Link href="/team" className="inline-flex items-center min-h-[36px] hover:text-white">
                  Our team
                </Link>
              </li>
              <li>
                <Link href="/gallery" className="inline-flex items-center min-h-[36px] hover:text-white">
                  Gallery
                </Link>
              </li>
              <li>
                <Link href="/reviews" className="inline-flex items-center min-h-[36px] hover:text-white">
                  Sample reviews
                </Link>
              </li>
              <li>
                <Link href="/contact" className="inline-flex items-center min-h-[36px] hover:text-white">
                  Contact
                </Link>
              </li>
              <li>
                <Link
                  href="/check-appointment-status"
                  className="inline-flex items-center min-h-[36px] hover:text-white"
                >
                  Check appointment status
                </Link>
              </li>
            </ul>
          </div>

          {/* Collapsible Link Group: Popular Treatments */}
          <div className="md:col-span-2 border-t border-white/10 pt-3 md:border-t-0 md:pt-0">
            <button
              type="button"
              onClick={() => toggleGroup("treatments")}
              aria-expanded={openGroup === "treatments"}
              className="md:hidden w-full min-h-[44px] flex items-center justify-between text-left text-base font-semibold text-white cursor-pointer"
            >
              <span>Treatments</span>
              <ChevronDown
                className={`w-5 h-5 transition-transform ${
                  openGroup === "treatments" ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>
            <p className="hidden md:block text-sm font-semibold text-white mb-3">
              Treatments
            </p>

            <ul
              className={`mt-2 md:mt-0 space-y-1.5 text-base text-slate-300 ${
                openGroup === "treatments" ? "block" : "hidden md:block"
              }`}
            >
              {TREATMENTS.slice(0, 5).map((t) => (
                <li key={t.id}>
                  <Link
                    href={`/treatments/${t.id}`}
                    className="inline-flex items-center min-h-[36px] hover:text-white"
                  >
                    {t.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/treatments"
                  className="inline-flex items-center min-h-[36px] text-marigold-400 font-medium hover:underline"
                >
                  View all ({TREATMENTS.length})
                </Link>
              </li>
            </ul>
          </div>

          {/* Collapsible Link Group: Clinic Hours & Legal */}
          <div className="md:col-span-3 border-t border-white/10 pt-3 md:border-t-0 md:pt-0">
            <button
              type="button"
              onClick={() => toggleGroup("contact")}
              aria-expanded={openGroup === "contact"}
              className="md:hidden w-full min-h-[44px] flex items-center justify-between text-left text-base font-semibold text-white cursor-pointer"
            >
              <span>Hours &amp; legal</span>
              <ChevronDown
                className={`w-5 h-5 transition-transform ${
                  openGroup === "contact" ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>
            <p className="hidden md:block text-sm font-semibold text-white mb-3">
              Hours &amp; legal
            </p>

            <div
              className={`mt-2 md:mt-0 space-y-3 text-sm text-slate-300 ${
                openGroup === "contact" ? "block" : "hidden md:block"
              }`}
            >
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-marigold-400 shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p>
                    {addressReady
                      ? clinicConfig.contact.addressLine1
                      : clinicConfig.contact.addressPlaceholder}
                  </p>
                  <p>{clinicConfig.contact.addressLine2}</p>
                  <p className="text-slate-400 mt-1">
                    {phoneReady
                      ? clinicConfig.contact.phoneDisplay
                      : clinicConfig.contact.phonePlaceholder}
                  </p>
                  <p className="text-slate-400">
                    {emailReady
                      ? clinicConfig.contact.email
                      : clinicConfig.contact.emailPlaceholder}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-marigold-400 shrink-0 mt-1" aria-hidden="true" />
                <div className="space-y-0.5">
                  {clinicConfig.contact.hours.map((h) => (
                    <p key={h.day}>
                      {h.day}: {h.time}
                    </p>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-x-4 gap-y-2 pt-1 text-sm">
                <Link href="/privacy-policy" className="hover:text-white underline">
                  Privacy Policy
                </Link>
                <Link href="/terms" className="hover:text-white underline">
                  Terms &amp; Conditions
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-6 md:pr-36 flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-slate-400">
          <p>
            © {new Date().getFullYear()} {clinicConfig.clinic.name} · Hyderabad (Demo website)
          </p>
          <p>Payment at clinic only</p>
        </div>
      </div>
    </footer>
  );
}
