"use client";

import { motion } from "framer-motion";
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
import { ContactForm } from "./ContactForm";
import { SiteFooter } from "./SiteFooter";

export function ContactSection() {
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
        className="py-12 sm:py-16 lg:py-20 bg-slate-50 border-t border-slate-200/80"
      >
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 space-y-8 sm:space-y-12">
          {/* Top Split: Contact Info + Google Maps Section */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 items-stretch">
            {/* Contact Information Card */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.08 }}
              transition={{ duration: 0.4 }}
              className="lg:col-span-5 flex flex-col justify-between space-y-6"
            >
              <div className="space-y-3">
                <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-700 text-xs font-bold uppercase tracking-wider">
                  Contact &amp; Location • Hyderabad
                </span>
                <h2
                  id="contact-heading"
                  className="text-2xl sm:text-4xl font-extrabold tracking-tight text-navy-900"
                >
                  Connect With{" "}
                  <span className="font-serif italic font-normal text-teal-600">
                    SmileCraft
                  </span>
                </h2>
                <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                  Prepared for a dental clinic operating in Hyderabad. Direct
                  phone, WhatsApp, and map actions activate once verified clinic
                  contact details are added in{" "}
                  <code className="text-xs bg-slate-200/70 px-1.5 py-0.5 rounded font-mono text-navy-900">
                    clinicConfig.ts
                  </code>
                  .
                </p>
              </div>

              <div className="space-y-3.5">
                {/* Address */}
                <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-white border border-slate-200/90 hover:border-teal-400/50 transition-colors">
                  <div className="w-10 h-10 rounded-xl bg-teal-50 flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5 text-teal-700" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-navy-900">
                      Clinic Address
                    </p>
                    <p className="text-sm text-slate-600 mt-0.5">
                      {addressReady
                        ? clinicConfig.contact.addressLine1
                        : clinicConfig.contact.addressPlaceholder}
                      <br />
                      {clinicConfig.contact.addressLine2}
                    </p>
                  </div>
                </div>

                {/* Phone & Email */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="flex items-start gap-3 p-4 rounded-2xl bg-white border border-slate-200/90">
                    <div className="w-10 h-10 rounded-xl bg-teal-50 flex items-center justify-center shrink-0">
                      <Phone className="w-4 h-4 text-teal-700" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-wider text-navy-900">
                        Phone
                      </p>
                      <p className="text-xs sm:text-sm font-semibold text-slate-600 mt-0.5 break-words">
                        {phoneReady
                          ? clinicConfig.contact.phoneDisplay
                          : clinicConfig.contact.phonePlaceholder}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-4 rounded-2xl bg-white border border-slate-200/90">
                    <div className="w-10 h-10 rounded-xl bg-teal-50 flex items-center justify-center shrink-0">
                      <Mail className="w-4 h-4 text-teal-700" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-wider text-navy-900">
                        Email
                      </p>
                      <p className="text-xs sm:text-sm font-semibold text-slate-600 mt-0.5 break-words">
                        {emailReady
                          ? clinicConfig.contact.email
                          : clinicConfig.contact.emailPlaceholder}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Opening Hours */}
                <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-white border border-slate-200/90">
                  <div className="w-10 h-10 rounded-xl bg-teal-50 flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5 text-teal-700" aria-hidden="true" />
                  </div>
                  <div className="w-full">
                    <p className="text-xs font-bold uppercase tracking-wider text-navy-900">
                      Opening Hours
                    </p>
                    <div className="mt-1 space-y-1 text-xs sm:text-sm text-slate-600">
                      {clinicConfig.contact.hours.map((h) => (
                        <div
                          key={h.day}
                          className="flex items-start justify-between gap-3"
                        >
                          <span className="shrink-0">{h.day}</span>
                          <span className="font-semibold text-navy-900 text-right">
                            {h.time}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Gated Action Buttons: Call Now, WhatsApp, Directions */}
                <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-2 pt-1">
                  {phoneReady ? (
                    <a
                      href={`tel:${clinicConfig.contact.phoneE164}`}
                      className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-xl bg-navy-900 text-white text-xs font-bold hover:bg-teal-700 transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 text-teal-300 shrink-0" aria-hidden="true" />
                      <span>Call Now</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled
                      title="Configure verified phone in src/config/clinicConfig.ts"
                      className="inline-flex items-center justify-center gap-1 px-2 py-2.5 rounded-xl bg-slate-100 text-slate-500 border border-slate-200 text-[11px] sm:text-xs font-semibold cursor-not-allowed"
                    >
                      <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">Call Pending</span>
                    </button>
                  )}

                  {whatsappReady && whatsappUrl ? (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-xl bg-[#128C7E] text-white text-xs font-bold hover:bg-[#075E54] transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>WhatsApp</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled
                      title="Configure verified WhatsApp number in src/config/clinicConfig.ts"
                      className="inline-flex items-center justify-center gap-1 px-2 py-2.5 rounded-xl bg-slate-100 text-slate-500 border border-slate-200 text-[11px] sm:text-xs font-semibold cursor-not-allowed"
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">WhatsApp</span>
                    </button>
                  )}

                  {directionsReady ? (
                    <a
                      href={clinicConfig.maps.directionsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-xl bg-teal-50 text-teal-800 border border-teal-200 text-xs font-bold hover:bg-teal-100 transition-colors"
                    >
                      <Navigation className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Directions</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled
                      title="Configure verified Google Maps directions URL in src/config/clinicConfig.ts"
                      className="inline-flex items-center justify-center gap-1 px-2 py-2.5 rounded-xl bg-slate-100 text-slate-500 border border-slate-200 text-[11px] sm:text-xs font-semibold cursor-not-allowed"
                    >
                      <Navigation className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">Directions</span>
                    </button>
                  )}
                </div>
              </div>
            </motion.div>

            {/* Google Maps Preview / Neutral Placeholder */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.08 }}
              transition={{ duration: 0.4, delay: 0.05 }}
              className="lg:col-span-7 flex flex-col rounded-3xl bg-white border border-slate-200/90 overflow-hidden shadow-[0_24px_60px_-24px_rgba(11,31,58,0.16)]"
            >
              <div className="px-5 py-3.5 border-b border-slate-200/80 bg-white flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Navigation className="w-4 h-4 text-teal-600" aria-hidden="true" />
                  <span className="text-xs sm:text-sm font-bold text-navy-900">
                    {mapReady
                      ? "Google Maps — Verified Clinic Location"
                      : "Location Map Preview — Hyderabad, India (Placeholder)"}
                  </span>
                </div>

                {directionsReady ? (
                  <a
                    href={clinicConfig.maps.directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-teal-700 transition-colors"
                  >
                    <span>Get Directions</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                ) : (
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                    Neutral Map Placeholder
                  </span>
                )}
              </div>

              <div className="relative flex-1 min-h-[260px] sm:min-h-[380px] bg-[#EBF3F5]">
                {mapReady ? (
                  <iframe
                    title="SmileCraft Dental Studio Authorized Google Map"
                    src={clinicConfig.maps.authorizedEmbedUrl}
                    className="absolute inset-0 w-full h-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                ) : (
                  /* Neutral architectural map placeholder without invented coordinates or street addresses */
                  <div className="absolute inset-0 overflow-hidden select-none">
                    <svg
                      viewBox="0 0 800 500"
                      preserveAspectRatio="xMidYMid slice"
                      className="w-full h-full"
                      role="img"
                      aria-label="Neutral map placeholder for Hyderabad dental clinic location"
                    >
                      <rect width="800" height="500" fill="#EDF4F7" />
                      <path
                        d="M520 40 C650 30 760 90 770 220 C780 340 690 420 570 390 C500 370 480 180 520 40 Z"
                        fill="#D5EFE7"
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
                      <path
                        d="M40 440 C190 340 290 240 420 205 C530 175 630 140 780 65"
                        stroke="#CBD5E1"
                        strokeWidth="2"
                        strokeDasharray="8 8"
                        fill="none"
                      />
                    </svg>

                    <div className="absolute left-1/2 top-[30%] sm:top-[40%] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center w-[88%] max-w-[260px]">
                      <div className="px-3 py-2 sm:px-4 sm:py-2.5 rounded-2xl bg-navy-900 text-white shadow-xl border border-white/20 text-center">
                        <p className="text-xs font-bold">
                          {clinicConfig.clinic.name}
                        </p>
                        <p className="text-[10px] sm:text-[11px] text-teal-300">
                          Hyderabad • Address Pending Verification
                        </p>
                      </div>
                      <div className="w-3.5 h-3.5 -mt-2 rotate-45 bg-navy-900 border-r border-b border-white/20" />
                      <span className="mt-1 w-3.5 h-3.5 rounded-full bg-teal-500 ring-4 ring-teal-400/40" />
                    </div>

                    <div className="absolute bottom-2.5 left-2.5 right-2.5 sm:bottom-4 sm:left-4 sm:right-auto max-w-md rounded-2xl bg-white/95 backdrop-blur-md border border-slate-200 px-3 py-2.5 sm:px-4 sm:py-3 shadow-md flex items-start gap-2">
                      <Info
                        className="w-4 h-4 text-teal-700 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div className="text-[11px] sm:text-xs text-slate-600 leading-snug sm:leading-relaxed">
                        <p className="font-bold text-navy-900">
                          Neutral Map Placeholder
                        </p>
                        <p>
                          An authorized lazy-loaded Google Maps iframe and Get
                          Directions link will appear here once a verified
                          clinic address is supplied.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>

          {/* Demo Contact Form Prototype */}
          <ContactForm />
        </div>
      </section>
  );
}

export function ContactMapFooter() {
  return (
    <>
      <ContactSection />
      <SiteFooter />
    </>
  );
}
