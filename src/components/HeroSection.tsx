"use client";

import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { BookAppointmentButton } from "./booking/BookAppointmentButton";

export function HeroSection() {
  return (
    <section
      id="home"
      aria-labelledby="hero-heading"
      className="relative overflow-hidden bg-navy-900 text-white h-[85svh] min-h-[500px] md:h-[80vh] md:min-h-[540px] flex items-end md:items-center"
    >
      {/* Full-width background photo with one-time subtle zoom-in on load */}
      <div
        aria-hidden="true"
        className="absolute inset-0 animate-hero-img-zoom will-change-transform"
      >
        <Image
          src="/images/hero-dental-care.jpg"
          alt="SmileCraft Dental Studio dentist consulting warmly with a smiling patient in a bright clinic"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[74%_15%] md:object-[76%_22%] lg:object-[78%_20%]"
        />
      </div>

      {/* Mobile gradient rising from bottom below the faces */}
      <div
        aria-hidden="true"
        className="md:hidden absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(11, 31, 58, 0.04) 0%, rgba(11, 31, 58, 0.14) 40%, rgba(11, 31, 58, 0.80) 68%, rgba(11, 31, 58, 0.96) 100%)",
        }}
      />

      {/* Desktop & tablet soft navy gradient on left, keeping faces bright on right */}
      <div
        aria-hidden="true"
        className="hidden md:block absolute inset-0"
        style={{
          background:
            "linear-gradient(90deg, rgba(11, 31, 58, 0.92) 0%, rgba(11, 31, 58, 0.78) 38%, rgba(11, 31, 58, 0.36) 62%, rgba(11, 31, 58, 0.05) 84%, rgba(11, 31, 58, 0) 100%)",
        }}
      />

      {/* Text & Single Primary Action: masked clip-path heading lines (80ms stagger), then subtext & CTA fade up */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 pt-8 md:py-12">
        <div className="max-w-lg md:max-w-sm lg:max-w-xl space-y-3 sm:space-y-4">
          <h1
            id="hero-heading"
            className="text-3xl leading-[1.16] sm:text-4xl lg:text-5xl font-bold tracking-tight text-white"
          >
            <span className="block overflow-hidden">
              <span
                className="block animate-hero-line"
                style={{ animationDelay: "0ms" }}
              >
                Gentle dental care
              </span>
            </span>
            <span className="block overflow-hidden">
              <span
                className="block animate-hero-line"
                style={{ animationDelay: "80ms" }}
              >
                in Hyderabad
              </span>
            </span>
          </h1>

          <p
            className="text-base sm:text-lg text-slate-100 leading-relaxed max-w-md animate-hero-fade-up"
            style={{ animationDelay: "200ms" }}
          >
            Clear advice and comfortable treatment for your whole family.
          </p>

          <div
            className="pt-1 animate-hero-fade-up"
            style={{ animationDelay: "280ms" }}
          >
            <BookAppointmentButton className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-teal-700 border border-white/20 text-white text-base font-semibold hover:bg-teal-600 transition-colors cursor-pointer">
              <span>Book appointment</span>
              <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
            </BookAppointmentButton>
          </div>
        </div>
      </div>
    </section>
  );
}
