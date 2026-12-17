"use client";

import { useEffect, useState } from "react";
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  Navigation,
  MessageCircle,
  ExternalLink,
  Info,
} from "lucide-react";
import {
  clinicConfig,
  isPhoneConfigured,
  isEmailConfigured,
  isAddressConfigured,
  isWhatsAppConfigured,
  isMapEmbedConfigured,
  isDirectionsConfigured,
  buildWhatsAppChatUrl,
} from "@/config/clinicConfig";
import {
  getIstClinicOpenStatus,
  type ClinicIstOpenStatus,
} from "@/lib/timezone/ist";
import { ContactForm } from "./ContactForm";
import { SiteFooter } from "./SiteFooter";

export function ContactSection({
  compactHome = false,
}: {
  compactHome?: boolean;
}) {
  const [istStatus, setIstStatus] = useState<ClinicIstOpenStatus | null>(null);
  const [demoNotice, setDemoNotice] = useState<string | null>(null);

  useEffect(() => {
    setIstStatus(getIstClinicOpenStatus(new Date()));
  }, []);

  const phoneReady = isPhoneConfigured();
  const emailReady = isEmailConfigured();
  const addressReady = isAddressConfigured();
  const whatsappReady = isWhatsAppConfigured();
  const mapReady = isMapEmbedConfigured();
  const directionsReady = isDirectionsConfigured();

  const whatsappUrl = buildWhatsAppChatUrl(
    "Hello SmileCraft Dental Studio, I would like to inquire about scheduling a dental consultation."
  );

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="py-10 sm:py-14 bg-mint-50/70 border-t border-slate-200/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-stretch">
          {/* Hours (Today Highlighted) & Contact Details */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2
                  id="contact-heading"
                  className="text-2xl sm:text-3xl font-bold text-navy-900"
                >
                  Location and hours
                </h2>
                {istStatus && (
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                      istStatus.isOpen
                        ? "bg-mint-100 text-teal-800 border border-teal-200"
                        : "bg-white text-navy-900 border border-slate-200"
                    }`}
                  >
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        istStatus.isOpen ? "bg-teal-700" : "bg-marigold-400"
                      }`}
                      aria-hidden="true"
                    />
                    {istStatus.statusLabel} (IST)
                  </span>
                )}
              </div>
              <p className="text-base text-slate-600 leading-relaxed">
                {istStatus
                  ? istStatus.detailText
                  : "Sample clinic schedule in India Standard Time (IST)."}
              </p>
            </div>

            <div className="space-y-3">
              {/* Opening Hours Card with Today's Timing Highlighted */}
              <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
                <div className="flex items-center gap-2 text-base font-semibold text-navy-900">
                  <Clock className="w-5 h-5 text-teal-700" aria-hidden="true" />
                  <span>Opening hours</span>
                </div>

                <div className="space-y-2 text-sm sm:text-base">
                  {clinicConfig.contact.hours.map((h, index) => {
                    const isSundayRow = /sunday/i.test(h.day);
                    const isHighlightedToday = istStatus
                      ? istStatus.isSunday === isSundayRow
                      : index === 0;
                    return (
                      <div
                        key={h.day}
                        className={`flex flex-col min-[430px]:flex-row min-[430px]:items-center justify-between gap-0.5 min-[430px]:gap-3 rounded-xl px-3 py-2 border ${
                          isHighlightedToday
                            ? "bg-mint-100 border-teal-700/40 font-semibold text-navy-900"
                            : "bg-slate-50/70 border-slate-100 text-slate-600"
                        }`}
                      >
                        <span className="min-w-0 break-words">
                          {h.day}
                          {isHighlightedToday && istStatus
                            ? ` (Today: ${istStatus.todayLabel})`
                            : ""}
                        </span>
                        <span className="min-[430px]:text-right text-sm">{h.time}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Address, Phone & Email */}
              <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 text-sm sm:text-base">
                <div className="flex items-start gap-3">
                  <MapPin
                    className="w-5 h-5 text-teal-700 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold text-navy-900">
                      {addressReady
                        ? clinicConfig.contact.addressLine1
                        : clinicConfig.contact.addressPlaceholder}
                    </p>
                    <p className="text-slate-600">
                      {clinicConfig.contact.addressLine2}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                  <div className="flex items-start gap-2.5">
                    <Phone
                      className="w-4 h-4 text-teal-700 shrink-0 mt-1"
                      aria-hidden="true"
                    />
                    <span className="text-slate-600 break-words">
                      {phoneReady
                        ? clinicConfig.contact.phoneDisplay
                        : clinicConfig.contact.phonePlaceholder}
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Mail
                      className="w-4 h-4 text-teal-700 shrink-0 mt-1"
                      aria-hidden="true"
                    />
                    <span className="text-slate-600 break-words">
                      {emailReady
                        ? clinicConfig.contact.email
                        : clinicConfig.contact.emailPlaceholder}
                    </span>
                  </div>
                </div>
              </div>

              {/* Contact Actions (44px+ tap targets) */}
              <div className="grid grid-cols-1 min-[375px]:grid-cols-3 gap-2">
                {phoneReady ? (
                  <a
                    href={`tel:${clinicConfig.contact.phoneE164}`}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-navy-900 text-white text-sm font-semibold hover:bg-teal-700 transition-colors"
                  >
                    <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Call</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setDemoNotice(
                        "Demo action: real clinic calling turns on after a verified phone number is added."
                      )
                    }
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-navy-900 text-sm font-semibold hover:bg-mint-100 cursor-pointer"
                  >
                    <Phone className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                    <span>Call (Demo)</span>
                  </button>
                )}

                {whatsappReady && whatsappUrl ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-navy-900 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setDemoNotice(
                        "Demo action: real WhatsApp messaging activates once clinic credentials are added."
                      )
                    }
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-navy-900 text-sm font-semibold hover:bg-mint-100 cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </button>
                )}

                {directionsReady ? (
                  <a
                    href={clinicConfig.maps.directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-mint-100 border border-teal-200 text-navy-900 text-sm font-semibold hover:bg-teal-100 transition-colors"
                  >
                    <Navigation className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                    <span>Directions</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setDemoNotice(
                        "Demo action: Google Maps directions open once a verified street address is added."
                      )
                    }
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-navy-900 text-sm font-semibold hover:bg-mint-100 cursor-pointer"
                  >
                    <Navigation className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                    <span>Directions</span>
                  </button>
                )}
              </div>

              {demoNotice && (
                <p
                  role="status"
                  className="rounded-xl bg-white border border-teal-200 px-3.5 py-2.5 text-sm text-navy-900 flex items-start gap-2"
                >
                  <Info className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{demoNotice}</span>
                </p>
              )}
            </div>
          </div>

          {/* Neutral Map Placeholder or Verified Google Map */}
          <div className="lg:col-span-7 flex flex-col rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Navigation className="w-4 h-4 text-teal-700" aria-hidden="true" />
                <span className="text-sm sm:text-base font-semibold text-navy-900">
                  {mapReady
                    ? "Clinic location map"
                    : "Hyderabad map placeholder (Demo)"}
                </span>
              </div>

              {directionsReady && (
                <a
                  href={clinicConfig.maps.directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-900 text-white text-sm font-semibold hover:bg-teal-700 transition-colors"
                >
                  <span>Open map</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}
            </div>

            <div className="relative flex-1 min-h-[250px] sm:min-h-[340px] bg-mint-50">
              {mapReady ? (
                <iframe
                  title="SmileCraft Dental Studio Authorized Google Map"
                  src={clinicConfig.maps.authorizedEmbedUrl}
                  className="absolute inset-0 w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              ) : (
                <div className="absolute inset-0 overflow-hidden select-none">
                  <svg
                    viewBox="0 0 800 500"
                    preserveAspectRatio="xMidYMid slice"
                    className="w-full h-full"
                    role="img"
                    aria-label="Neutral Hyderabad map placeholder"
                  >
                    <rect width="800" height="500" fill="#E8F5F2" />
                    <path
                      d="M520 40 C650 30 760 90 770 220 C780 340 690 420 570 390 C500 370 480 180 520 40 Z"
                      fill="#D0EBE4"
                    />
                    <g stroke="#FFFFFF" strokeWidth="10" fill="none">
                      <path d="M0 120 Q220 150 470 110 T800 95" />
                      <path d="M0 320 Q240 295 490 345 T800 320" />
                      <path d="M160 0 L190 500" />
                      <path d="M380 0 Q390 250 355 500" />
                    </g>
                    <path
                      d="M40 440 C190 340 290 240 420 205 C530 175 630 140 780 65"
                      stroke="#FFFFFF"
                      strokeWidth="22"
                      strokeLinecap="round"
                      fill="none"
                    />
                  </svg>

                  <div className="absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center w-[86%] max-w-[260px]">
                    <div className="px-4 py-2.5 rounded-xl bg-navy-900 text-white shadow-sm text-center">
                      <p className="text-sm font-bold">
                        {clinicConfig.clinic.name}
                      </p>
                      <p className="text-xs text-marigold-400">
                        Hyderabad · Address pending
                      </p>
                    </div>
                    <div className="w-3 h-3 -mt-1.5 rotate-45 bg-navy-900" />
                    <span className="mt-1 w-3 h-3 rounded-full bg-teal-700 ring-4 ring-white" />
                  </div>

                  <div className="absolute bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-auto max-w-md rounded-xl bg-white/95 border border-slate-200 px-3.5 py-2.5 flex items-start gap-2">
                    <Info
                      className="w-4 h-4 text-teal-700 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <p className="text-xs sm:text-sm text-navy-900 leading-snug">
                      Live Google Maps preview enables once a verified clinic street
                      address is supplied.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {!compactHome && <ContactForm />}
      </div>
    </section>
  );
}

export function ContactMapFooter({
  compactHome = false,
}: {
  compactHome?: boolean;
}) {
  return (
    <>
      <ContactSection compactHome={compactHome} />
      <SiteFooter />
    </>
  );
}
