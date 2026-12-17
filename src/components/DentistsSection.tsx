"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useReducedMotion } from "framer-motion";
import {
  CalendarPlus,
  Languages,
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
    const idx = Math.round(el.scrollLeft / (cardWidth + 12));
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
        left: child.offsetLeft - 16,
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
      className="py-10 sm:py-14 bg-white border-b border-slate-200/80 overflow-x-clip"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {compactHeading ? (
          <h2 id="dentists-heading" className="sr-only">
            Clinical team directory
          </h2>
        ) : (
          <div className="space-y-1.5 max-w-2xl">
            <h2
              id="dentists-heading"
              className="text-2xl sm:text-3xl font-bold text-navy-900"
            >
              Meet our dentists (Demo profiles)
            </h2>
            <p className="text-base text-slate-600">
              Placeholder team profiles showing consultation focus, languages, and
              sample clinic hours.
            </p>
          </div>
        )}

        {/* Swipeable cards on mobile with next card peeking (w-[78%]); 3-column grid on desktop */}
        <div
          role="region"
          aria-roledescription="carousel"
          aria-label="Dentist profiles carousel"
          tabIndex={0}
          onKeyDown={handleKeyDown}
          className="focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-2xl"
        >
          <div
            ref={carouselRef}
            onScroll={handleScroll}
            className="flex md:grid md:grid-cols-3 gap-3.5 sm:gap-5 overflow-x-auto md:overflow-visible snap-x snap-mandatory scrollbar-none -mx-4 px-4 pb-2 md:mx-0 md:px-0 md:pb-0"
          >
            {DENTISTS.map((dentist, index) => (
              <article
                key={dentist.id}
                onMouseEnter={() => setActiveSlide(index)}
                className="shrink-0 w-[78%] sm:w-[68%] md:w-auto snap-start rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between hover:border-teal-700/60 transition-colors"
              >
                <div>
                  <div className="relative aspect-[4/3] bg-mint-50 overflow-hidden">
                    <Image
                      src={dentist.image}
                      alt={dentist.imageAlt}
                      fill
                      sizes="(max-width: 768px) 78vw, 33vw"
                      className="object-cover object-top"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-white/95 text-navy-900 text-xs font-medium border border-slate-200">
                      Demo profile
                    </span>
                  </div>

                  <div className="p-4 sm:p-5 space-y-2.5">
                    <div>
                      <h3 className="text-lg font-bold text-navy-900">
                        {dentist.name}
                      </h3>
                      <p className="text-sm font-semibold text-teal-700">
                        {dentist.focusArea}
                      </p>
                      <p className="text-sm text-slate-500 mt-0.5">
                        {dentist.credentialsPlaceholder}
                      </p>
                    </div>

                    <p className="text-base text-slate-600 line-clamp-3">
                      {dentist.bio}
                    </p>

                    <div className="space-y-1 text-sm text-slate-600 pt-1">
                      <p className="flex items-center gap-2">
                        <Languages
                          className="w-4 h-4 text-teal-700 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{dentist.languages.join(", ")}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Clock
                          className="w-4 h-4 text-teal-700 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{dentist.availabilityNote}</span>
                      </p>
                    </div>
                  </div>
                </div>

                <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2.5">
                  <Link
                    href={`/team/${dentist.id}`}
                    className="min-h-[44px] inline-flex items-center justify-center px-3 py-2 rounded-xl border border-slate-200 text-navy-900 text-sm font-semibold hover:bg-mint-50 transition-colors"
                  >
                    Profile
                  </Link>
                  <BookAppointmentButton
                    preferredDentistId={dentist.id}
                    onAfterTrigger={() => onSelectDentist?.(dentist.id)}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-navy-900 transition-colors cursor-pointer"
                  >
                    <CalendarPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Book</span>
                  </BookAppointmentButton>
                </div>
              </article>
            ))}
          </div>

          {/* Mobile Controls */}
          <div className="mt-3 flex md:hidden items-center justify-between gap-3">
            <div
              className="flex items-center gap-2"
              role="tablist"
              aria-label="Dentist slide indicators"
            >
              {DENTISTS.map((d, idx) => (
                <button
                  key={d.id}
                  type="button"
                  role="tab"
                  aria-selected={activeSlide === idx}
                  aria-label={`View ${d.name}`}
                  onClick={() => scrollToSlide(idx)}
                  className={`h-2.5 rounded-full transition-all cursor-pointer ${
                    activeSlide === idx
                      ? "w-7 bg-teal-700"
                      : "w-2.5 bg-slate-300"
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous dentist"
                onClick={() => scrollToSlide(activeSlide - 1)}
                disabled={activeSlide === 0}
                className="w-11 h-11 rounded-xl border border-slate-200 bg-white text-navy-900 flex items-center justify-center disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Next dentist"
                onClick={() => scrollToSlide(activeSlide + 1)}
                disabled={activeSlide === DENTISTS.length - 1}
                className="w-11 h-11 rounded-xl border border-slate-200 bg-white text-navy-900 flex items-center justify-center disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
