"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  CalendarPlus,
  Languages,
  BadgeInfo,
  Clock,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { DENTISTS } from "@/data/clinicData";
import { BookAppointmentButton } from "./booking/BookAppointmentButton";

interface DentistsSectionProps {
  onSelectDentist?: (dentistId: string) => void;
  compactHeading?: boolean;
}

export function DentistsSection({
  onSelectDentist,
  compactHeading = false,
}: DentistsSectionProps) {
  const carouselRef = useRef<HTMLDivElement>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const prefersReduced = useReducedMotion();

  const handleScroll = () => {
    const el = carouselRef.current;
    if (!el || el.clientWidth === 0) return;
    const cardWidth = el.firstElementChild?.getBoundingClientRect().width ?? 280;
    const idx = Math.round(el.scrollLeft / (cardWidth + 14));
    setActiveSlide(Math.max(0, Math.min(DENTISTS.length - 1, idx)));
  };

  const scrollToSlide = (index: number) => {
    const clamped = Math.max(0, Math.min(DENTISTS.length - 1, index));
    setActiveSlide(clamped);
    const el = carouselRef.current;
    if (!el) return;
    const child = el.children[clamped] as HTMLElement | undefined;
    if (child && el.scrollWidth > el.clientWidth + 4) {
      el.scrollTo({
        left: child.offsetLeft - 14,
        behavior: prefersReduced ? "auto" : "smooth",
      });
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      scrollToSlide(activeSlide - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      scrollToSlide(activeSlide + 1);
    }
  };

  return (
    <section
      id="dentists"
      aria-labelledby="dentists-heading"
      className="py-12 sm:py-16 lg:py-24 bg-slate-50/80 border-y border-slate-200/70 overflow-x-clip"
    >
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
        {/* Section Header */}
        {compactHeading ? (
          <h2 id="dentists-heading" className="sr-only">
            Clinical Team Roster
          </h2>
        ) : (
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.08 }}
            transition={{ duration: 0.4 }}
            className="max-w-3xl mx-auto text-center space-y-2.5 sm:space-y-4 mb-7 sm:mb-10"
          >
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-teal-200 text-teal-700 text-xs font-bold uppercase tracking-wider shadow-sm">
              Our Dentists • Fictional Demo Profiles
            </span>
            <h2
              id="dentists-heading"
              className="text-2xl sm:text-4xl font-extrabold tracking-tight text-navy-900"
            >
              Meet the Care Team{" "}
              <span className="font-serif italic font-normal text-teal-600">
                (Demo Roster)
              </span>
            </h2>
            <p className="text-slate-600 text-sm sm:text-lg">
              Below are clearly marked fictional placeholder clinician cards for
              demonstration. Verified clinician names and Dental Council details
              will replace these before clinic launch.
            </p>
          </motion.div>
        )}

        {/* Accessible Carousel Region: Mobile 1-card swipe, Tablet 2 cols, Desktop 3 cols */}
        <div
          role="region"
          aria-roledescription="carousel"
          aria-label="Care Team clinician profiles"
          tabIndex={0}
          onKeyDown={handleKeyDown}
          className="focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-3xl"
        >
          <div
            ref={carouselRef}
            onScroll={handleScroll}
            aria-label="Dentist profiles carousel"
            className="flex md:grid md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-5 lg:gap-6 overflow-x-auto md:overflow-visible snap-x snap-mandatory scrollbar-none -mx-3.5 px-3.5 pb-2 md:mx-0 md:px-0 md:pb-0"
          >
            {DENTISTS.map((dentist, index) => {
              const isHighlighted = activeSlide === index;
              const slideX = prefersReduced ? 0 : index % 2 === 0 ? -22 : 22;
              return (
                <motion.article
                  key={dentist.id}
                  initial={prefersReduced ? false : { opacity: 0, x: slideX, y: 12 }}
                  whileInView={{ opacity: 1, x: 0, y: 0 }}
                  viewport={{ once: true, amount: 0.08 }}
                  transition={{
                    duration: 0.42,
                    delay: index * 0.06,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  onMouseEnter={() => setActiveSlide(index)}
                  className={`group shrink-0 w-[86%] sm:w-[70%] md:w-auto snap-center rounded-2xl sm:rounded-3xl bg-white border overflow-hidden shadow-sm hover:shadow-[0_24px_50px_-18px_rgba(11,31,58,0.22)] hover:-translate-y-1 transition-all duration-300 flex flex-col ${
                    isHighlighted
                      ? "border-teal-500/70 ring-1 ring-teal-500/20"
                      : "border-slate-200/90 hover:border-teal-500/40"
                  }`}
                >
                  {/* Compact Portrait Frame */}
                  <div className="relative aspect-[16/10] sm:aspect-[4/3] max-h-56 sm:max-h-64 overflow-hidden bg-slate-100">
                    <Image
                      src={dentist.image}
                      alt={dentist.imageAlt}
                      fill
                      sizes="(max-width: 768px) 86vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover object-top group-hover:scale-105 transition-transform duration-500"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-navy-950/20 to-transparent"
                    />
                    <div className="absolute top-3 left-3">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-navy-950/90 backdrop-blur-sm text-white text-[10px] sm:text-[11px] font-semibold border border-white/20">
                        <BadgeInfo
                          className="w-3 h-3 text-teal-300"
                          aria-hidden="true"
                        />
                        {dentist.placeholderTag}
                      </span>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-3.5 sm:space-y-4">
                    <div className="space-y-2">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                          {dentist.focusArea}
                        </p>
                        <h3 className="text-base sm:text-xl font-bold text-navy-900 mt-0.5">
                          {dentist.name}
                        </h3>
                        <p className="text-xs text-slate-500 italic mt-0.5">
                          {dentist.credentialsPlaceholder}
                        </p>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-3">
                        {dentist.bio}
                      </p>

                      <div className="pt-1 space-y-1.5 text-xs text-slate-600">
                        <div className="flex items-center gap-2">
                          <Languages
                            className="w-3.5 h-3.5 text-teal-600 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate">
                            <strong className="font-semibold text-navy-900">
                              Languages:
                            </strong>{" "}
                            {dentist.languages.join(", ")}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock
                            className="w-3.5 h-3.5 text-teal-600 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate">
                            {dentist.availabilityNote}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-1 grid grid-cols-2 gap-2">
                      <Link
                        href={`/team/${dentist.id}`}
                        className="inline-flex items-center justify-center gap-1 px-2.5 py-2.5 rounded-xl bg-teal-50 text-teal-800 font-semibold text-xs sm:text-sm border border-teal-200/80 hover:bg-teal-100/80 active:scale-[0.98] transition-all whitespace-nowrap"
                      >
                        <span>View Profile</span>
                      </Link>
                      <BookAppointmentButton
                        preferredDentistId={dentist.id}
                        onAfterTrigger={() => onSelectDentist?.(dentist.id)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-navy-900 text-white font-semibold text-xs sm:text-sm hover:bg-teal-700 active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
                      >
                        <CalendarPlus
                          className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-teal-300 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="hidden sm:inline">Book Appointment</span>
                        <span className="sm:hidden">Book</span>
                      </BookAppointmentButton>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>

          {/* Accessible Pagination & Prev/Next Controls (Mobile, Tablet & Desktop focus nav) */}
          <div className="mt-4 sm:mt-6 flex items-center justify-between gap-3">
            <div
              className="flex items-center gap-1.5"
              role="tablist"
              aria-label="Clinician carousel slides"
            >
              {DENTISTS.map((d, idx) => (
                <button
                  key={d.id}
                  type="button"
                  role="tab"
                  aria-selected={activeSlide === idx}
                  aria-label={`Select ${d.name} (${idx + 1} of ${DENTISTS.length})`}
                  onClick={() => scrollToSlide(idx)}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    activeSlide === idx
                      ? "w-7 bg-navy-900"
                      : "w-2.5 bg-slate-300 hover:bg-teal-400"
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] font-medium text-slate-500 hidden sm:inline">
                {activeSlide + 1} / {DENTISTS.length} clinicians
              </span>
              <span className="text-[11px] font-medium text-slate-500 sm:hidden">
                Swipe cards
              </span>
              <button
                type="button"
                aria-label="Previous dentist"
                onClick={() => scrollToSlide(activeSlide - 1)}
                disabled={activeSlide === 0}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-slate-200 bg-white text-navy-900 hover:border-teal-500 flex items-center justify-center disabled:opacity-40 cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Next dentist"
                onClick={() => scrollToSlide(activeSlide + 1)}
                disabled={activeSlide === DENTISTS.length - 1}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-slate-200 bg-white text-navy-900 hover:border-teal-500 flex items-center justify-center disabled:opacity-40 cursor-pointer transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
