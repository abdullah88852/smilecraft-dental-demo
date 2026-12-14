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
      className="relative overflow-hidden bg-navy-950 text-white min-h-[540px] flex items-end md:block md:min-h-0"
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

      {/* Mobile Full-Bleed Background Canvas */}
      <div aria-hidden="true" className="md:hidden absolute inset-0 overflow-hidden">
        <Image
          src="/images/hero-dental-care.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-[70%_22%]"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(6, 19, 38, 0.24) 0%, rgba(11, 31, 58, 0.58) 46%, rgba(6, 19, 38, 0.94) 100%)",
          }}
        />
      </div>

      {/* Main Content Container */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-5 pt-44 pb-10 md:px-6 lg:px-8 md:py-20 lg:py-28">
        <div className="max-w-sm md:max-w-xl lg:max-w-[35rem] space-y-3.5 md:space-y-6">
          {/* Mobile Minimal Eyebrow Label */}
          <p className="md:hidden text-[11px] font-bold uppercase tracking-[0.22em] text-teal-300">
            PREMIUM DENTAL CARE
          </p>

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

          {/* Main Headline (Single semantic H1 shared cleanly across breakpoints) */}
          <motion.h1
            id="hero-heading"
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="text-[2.125rem] leading-[1.08] md:text-5xl lg:text-[3.5rem] lg:leading-[1.06] font-extrabold tracking-tight text-white"
          >
            <span className="md:hidden">
              Your Smile,{" "}
              <span className="font-serif italic font-normal text-teal-300">
                Our Priority.
              </span>
            </span>
            <span className="hidden md:inline">
              Your Smile Deserves{" "}
              <span className="font-serif italic font-normal text-teal-300">
                Exceptional Care.
              </span>
            </span>
          </motion.h1>

          {/* Supporting Description */}
          <motion.p
            initial={prefersReduced ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="text-[15px] leading-relaxed md:text-lg text-slate-200/95 max-w-xs md:max-w-lg"
          >
            <span className="md:hidden">
              Thoughtful dental care and modern treatments designed around your comfort.
            </span>
            <span className="hidden md:inline">
              Discover thoughtful dental care, modern treatment options and a
              welcoming experience designed around your smile.
            </span>
          </motion.p>

          {/* Primary & Secondary Action Buttons */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col md:flex-row items-stretch md:items-center gap-3 md:gap-3.5 pt-1.5 md:pt-1"
          >
            <BookAppointmentButton
              className="w-full md:w-auto group inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl md:rounded-2xl bg-teal-500 text-navy-950 font-bold text-sm md:text-base shadow-[0_14px_30px_-8px_rgba(20,184,166,0.5)] hover:bg-teal-400 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 whitespace-nowrap cursor-pointer"
            >
              <span className="md:hidden">Book Appointment</span>
              <span className="hidden md:inline">Book an Appointment</span>
              <ArrowRight
                className="w-4 h-4 text-navy-950 group-hover:translate-x-0.5 transition-transform shrink-0"
                aria-hidden="true"
              />
            </BookAppointmentButton>

            <Link
              href="/treatments"
              className="hidden md:inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-white/10 backdrop-blur-md text-white font-semibold text-base border border-white/25 hover:bg-white/20 hover:border-teal-300/60 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 text-teal-300 shrink-0" aria-hidden="true" />
              <span>Explore Treatments</span>
            </Link>
          </motion.div>

          {/* Honest Studio Info Strip + Preserved Contact/Phone Action (Desktop & Tablet Only) */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="hidden md:grid grid-cols-2 gap-3 pt-4 border-t border-white/15"
          >
            <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-white/[0.08] backdrop-blur-sm border border-white/15">
              <div className="w-8 h-8 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4 text-teal-300" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-teal-200">
                  Studio Hours
                </p>
                <p className="text-xs text-slate-200 mt-0.5 leading-snug">
                  Mon–Sat • 9:30 AM – 8 PM
                </p>
              </div>
            </div>

            {phoneReady ? (
              <a
                href={`tel:${clinicConfig.contact.phoneE164}`}
                className="flex items-start gap-2.5 p-3 rounded-2xl bg-white/[0.08] backdrop-blur-sm border border-white/15 hover:border-teal-300/40 transition-colors"
              >
                <div className="w-8 h-8 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4 text-teal-300" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-teal-200">
                    Call Studio
                  </p>
                  <p className="text-xs text-slate-200 mt-0.5 leading-snug truncate">
                    {clinicConfig.contact.phoneDisplay}
                  </p>
                </div>
              </a>
            ) : (
              <Link
                href="/#contact"
                className="flex items-start gap-2.5 p-3 rounded-2xl bg-white/[0.08] backdrop-blur-sm border border-white/15 hover:border-teal-300/40 transition-colors"
              >
                <div className="w-8 h-8 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4 text-teal-300" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-teal-200">
                    Contact &amp; Location
                  </p>
                  <p className="text-xs text-slate-200 mt-0.5 leading-snug">
                    Transparent demo info
                  </p>
                </div>
              </Link>
            )}
          </motion.div>
        </div>
      </div>

      {/* Screen-reader accessible description of the background photography */}
      <span className="sr-only">
        Background photography: a calm SmileCraft Dental Studio clinician in navy
        clinical attire consulting warmly with a smiling adult patient in a
        modern daylight-filled dental operatory.
      </span>
    </section>
  );
}
