"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Clock,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { clinicConfig, isPhoneConfigured } from "@/config/clinicConfig";
import { BookAppointmentButton } from "./booking/BookAppointmentButton";

export function HeroSection() {
  const phoneReady = isPhoneConfigured();
  const prefersReduced = useReducedMotion();

  return (
    <section
      id="home"
      aria-labelledby="hero-heading"
      className="relative overflow-hidden bg-navy-950 text-white"
    >
      {/* Desktop & Tablet Full-Bleed Cinematic Photography Canvas */}
      <div
        aria-hidden="true"
        className="hidden md:block absolute inset-0 overflow-hidden"
      >
        <motion.div
          initial={false}
          animate={
            prefersReduced
              ? undefined
              : {
                  scale: [1, 1.04, 1],
                }
          }
          transition={
            prefersReduced
              ? undefined
              : {
                  duration: 24,
                  repeat: Infinity,
                  ease: "easeInOut",
                }
          }
          className="relative w-full h-full"
        >
          <Image
            src="/images/hero-dental-care.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-[76%_24%] lg:object-[78%_22%]"
          />
        </motion.div>

        {/* Directional Dark Navy Gradient Overlay on Left, Keeping Dentist & Patient Clear on Right */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, rgba(6, 19, 38, 0.96) 0%, rgba(11, 31, 58, 0.90) 36%, rgba(11, 31, 58, 0.54) 56%, rgba(11, 31, 58, 0.14) 78%, rgba(6, 19, 38, 0.06) 100%)",
          }}
        />
        {/* Subtle bottom grounding vignette */}
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-navy-950/75 via-navy-950/20 to-transparent" />
        {/* Subtle teal editorial accent glow on left corner */}
        <div className="absolute -top-20 -left-20 w-[30rem] h-[30rem] rounded-full bg-teal-500/15 blur-3xl" />
      </div>

      {/* Mobile Top Visual Showcase (Connected Full-Width Scene, Uncropped Dentist & Patient) */}
      <div className="md:hidden relative w-full aspect-[16/10] bg-navy-950 overflow-hidden">
        <Image
          src="/images/hero-dental-care.jpg"
          alt="SmileCraft Dental Studio clinician in navy attire consulting with a smiling patient inside a sunlit modern dental operatory"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[72%_22%]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/25 to-navy-950/15"
        />
        <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-navy-950/85 backdrop-blur-md border border-teal-400/35 text-teal-200 text-[11px] font-semibold">
            <MapPin className="w-3 h-3 text-teal-400 shrink-0" aria-hidden="true" />
            <span>Hyderabad, India • Dental Studio Showcase</span>
          </span>
        </div>
      </div>

      {/* Main Content Container */}
      <div className="relative z-10 max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-4 pb-9 sm:py-16 md:py-20 lg:py-28">
        <div className="max-w-xl lg:max-w-[35rem] space-y-4 sm:space-y-6">
          {/* Desktop Location Badge */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="hidden md:inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-500/15 border border-teal-400/35 text-teal-200 text-xs sm:text-sm font-semibold backdrop-blur-sm"
          >
            <MapPin className="w-3.5 h-3.5 text-teal-300 shrink-0" aria-hidden="true" />
            <span>SmileCraft Dental Studio • Hyderabad, India</span>
          </motion.div>

          {/* Main Headline */}
          <motion.h1
            id="hero-heading"
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="text-[1.95rem] leading-[1.1] sm:text-5xl lg:text-[3.5rem] lg:leading-[1.06] font-extrabold tracking-tight text-white"
          >
            Your Smile Deserves{" "}
            <span className="font-serif italic font-normal text-teal-300">
              Exceptional Care.
            </span>
          </motion.h1>

          {/* Supporting Description */}
          <motion.p
            initial={prefersReduced ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="text-sm sm:text-lg text-slate-200/95 leading-relaxed max-w-lg"
          >
            Discover thoughtful dental care, modern treatment options and a
            welcoming experience designed around your smile.
          </motion.p>

          {/* Primary & Secondary Action Buttons */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:flex sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3.5 pt-1"
          >
            <BookAppointmentButton
              className="group inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-3 sm:py-3.5 rounded-xl sm:rounded-2xl bg-teal-500 text-navy-950 font-bold text-xs sm:text-base shadow-[0_14px_30px_-8px_rgba(20,184,166,0.5)] hover:bg-teal-400 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 whitespace-nowrap cursor-pointer"
            >
              <span>Book an Appointment</span>
              <ArrowRight
                className="w-4 h-4 text-navy-950 group-hover:translate-x-0.5 transition-transform shrink-0"
                aria-hidden="true"
              />
            </BookAppointmentButton>

            <Link
              href="/treatments"
              className="inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-3 sm:py-3.5 rounded-xl sm:rounded-2xl bg-white/10 backdrop-blur-md text-white font-semibold text-xs sm:text-base border border-white/25 hover:bg-white/20 hover:border-teal-300/60 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 text-teal-300 shrink-0" aria-hidden="true" />
              <span>Explore Treatments</span>
            </Link>
          </motion.div>

          {/* Honest Studio Info Strip + Preserved Contact/Phone Action */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="grid grid-cols-2 gap-2.5 sm:gap-3 pt-3 sm:pt-4 border-t border-white/15"
          >
            <div className="flex items-start gap-2.5 p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-white/[0.08] backdrop-blur-sm border border-white/15">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center shrink-0">
                <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-teal-300" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-teal-200">
                  Studio Hours
                </p>
                <p className="text-[11px] sm:text-xs text-slate-200 mt-0.5 leading-snug">
                  Mon–Sat • 9:30 AM – 8 PM
                </p>
              </div>
            </div>

            {phoneReady ? (
              <a
                href={`tel:${clinicConfig.contact.phoneE164}`}
                className="flex items-start gap-2.5 p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-white/[0.08] backdrop-blur-sm border border-white/15 hover:border-teal-300/40 transition-colors"
              >
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center shrink-0">
                  <Phone className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-teal-300" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-teal-200">
                    Call Studio
                  </p>
                  <p className="text-[11px] sm:text-xs text-slate-200 mt-0.5 leading-snug truncate">
                    {clinicConfig.contact.phoneDisplay}
                  </p>
                </div>
              </a>
            ) : (
              <Link
                href="/#contact"
                className="flex items-start gap-2.5 p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-white/[0.08] backdrop-blur-sm border border-white/15 hover:border-teal-300/40 transition-colors"
              >
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-teal-300" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-teal-200">
                    Contact &amp; Location
                  </p>
                  <p className="text-[11px] sm:text-xs text-slate-200 mt-0.5 leading-snug">
                    Transparent demo info
                  </p>
                </div>
              </Link>
            )}
          </motion.div>
        </div>
      </div>

      {/* Screen-reader accessible description of the desktop background photography */}
      <span className="sr-only">
        Background photography: a calm SmileCraft Dental Studio clinician in navy
        clinical attire consulting warmly with a smiling adult patient in a
        modern daylight-filled dental operatory.
      </span>
    </section>
  );
}
