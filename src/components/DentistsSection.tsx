"use client";

import { useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Clock,
  Languages,
  RotateCw,
  Stethoscope,
} from "lucide-react";
import { DENTISTS } from "@/data/clinicData";
import { BookAppointmentButton } from "./booking/BookAppointmentButton";

type Dentist = (typeof DENTISTS)[number];

interface DentistsSectionProps {
  onSelectDentist?: (dentistId: string) => void;
  compactHeading?: boolean;
}

function FlipDentistCard({
  dentist,
  onSelectDentist,
  onActivate,
}: {
  dentist: Dentist;
  onSelectDentist?: (dentistId: string) => void;
  onActivate: () => void;
}) {
  const [flipped, setFlipped] = useState(false);
  const prefersReduced = useReducedMotion();
  const hoverTimestampRef = useRef<number>(0);

  const canHoverFlip = (pointerType: string) =>
    pointerType === "mouse" &&
    typeof window !== "undefined" &&
    window.innerWidth >= 768 &&
    window.matchMedia("(hover: hover)").matches;

  const toggleFlip = (e: MouseEvent<HTMLElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest("a, button")) return;
    // Prevent a synthetic mouse hover+click pair from flipping true then immediately false
    if (Date.now() - hoverTimestampRef.current < 180) return;
    setFlipped((prev) => !prev);
  };

  const handleCardKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest("a, button") && target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setFlipped((prev) => !prev);
    }
  };

  return (
    <article
      onMouseEnter={onActivate}
      onPointerEnter={(e) => {
        if (canHoverFlip(e.pointerType)) {
          hoverTimestampRef.current = Date.now();
          setFlipped(true);
        }
      }}
      onPointerLeave={(e) => {
        if (canHoverFlip(e.pointerType)) {
          setFlipped(false);
        }
      }}
      onClick={toggleFlip}
      onKeyDown={handleCardKeyDown}
      tabIndex={0}
      role="group"
      aria-label={`${dentist.name}, ${dentist.focusArea}. Press Enter or Space to flip for timings and booking.`}
      style={{ perspective: "1200px" }}
      className="shrink-0 w-[82%] sm:w-[68%] md:w-auto snap-start h-[430px] sm:h-[435px] rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer"
    >
      <motion.div
        animate={
          prefersReduced
            ? { rotateY: 0 }
            : { rotateY: flipped ? 180 : 0 }
        }
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        style={{ transformStyle: "preserve-3d" }}
        className="relative w-full h-full"
      >
        {/* Front Face */}
        <div
          style={{ backfaceVisibility: "hidden" }}
          className={`absolute inset-0 rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between transition-opacity duration-200 ${
            prefersReduced && flipped ? "opacity-0 pointer-events-none" : "opacity-100"
          } ${!prefersReduced && flipped ? "pointer-events-none" : "pointer-events-auto"}`}
        >
          <div className="relative flex-1 bg-mint-50 overflow-hidden">
            <Image
              src={dentist.image}
              alt={dentist.imageAlt}
              fill
              sizes="(max-width: 768px) 82vw, 33vw"
              className="object-cover object-top"
            />
            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-white/95 text-navy-900 text-xs font-medium border border-slate-200">
              Demo profile
            </span>
            <span className="md:hidden absolute bottom-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-navy-900/90 text-white text-[11px] font-medium">
              <RotateCw className="w-3 h-3 text-teal-300" aria-hidden="true" />
              <span>Tap to flip</span>
            </span>
          </div>

          <div className="p-4 sm:p-5 bg-white space-y-1 border-t border-slate-100">
            <h3 className="text-lg font-bold text-navy-900">{dentist.name}</h3>
            <p className="text-sm font-semibold text-teal-700">{dentist.focusArea}</p>
            <p className="hidden md:block text-xs text-slate-500 pt-0.5">
              Hover or press Enter for timings &amp; booking
            </p>
          </div>
        </div>

        {/* Back Face */}
        <div
          style={{
            backfaceVisibility: "hidden",
            transform: prefersReduced ? "none" : "rotateY(180deg)",
          }}
          className={`absolute inset-0 rounded-2xl bg-white border border-teal-700/40 overflow-hidden shadow-sm p-4 sm:p-5 flex flex-col justify-between gap-2 transition-opacity duration-200 ${
            prefersReduced && !flipped ? "opacity-0 pointer-events-none" : "opacity-100"
          } ${!prefersReduced && !flipped ? "pointer-events-none" : "pointer-events-auto"}`}
        >
          <div className="space-y-2.5 min-h-0 overflow-y-auto pr-0.5">
            <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="min-w-0">
                <p className="text-base font-bold text-navy-900 truncate">{dentist.name}</p>
                <p className="text-xs font-semibold text-teal-700 truncate">
                  {dentist.credentialsPlaceholder}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFlipped(false)}
                aria-label={`Flip ${dentist.name} card back to front`}
                className="md:hidden shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-mint-50 border border-teal-200 text-[11px] font-medium text-teal-900 cursor-pointer"
              >
                <RotateCw className="w-3 h-3" aria-hidden="true" />
                <span>Front</span>
              </button>
            </div>

            <div className="space-y-2 text-xs sm:text-sm text-slate-700">
              <p className="flex items-start gap-2">
                <Stethoscope className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span className="line-clamp-4">
                  <strong className="text-navy-900 font-semibold">Expertise:</strong>{" "}
                  {dentist.focusArea} — {dentist.bio}
                </span>
              </p>
              <p className="flex items-start gap-2">
                <Languages className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="text-navy-900 font-semibold">Languages:</strong>{" "}
                  {dentist.languages.join(", ")}
                </span>
              </p>
              <p className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="text-navy-900 font-semibold">Timings:</strong>{" "}
                  {dentist.availabilityNote}
                </span>
              </p>
            </div>
          </div>

          <div className="pt-2.5 border-t border-slate-100 grid grid-cols-2 gap-2.5 shrink-0 bg-white">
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
        </div>
      </motion.div>
    </article>
  );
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
              Placeholder team profiles showing consultation focus, languages, and sample clinic hours.
            </p>
          </div>
        )}

        <div
          role="region"
          aria-roledescription="carousel"
          aria-label="Dentist profiles carousel"
          onKeyDown={handleKeyDown}
          className="rounded-2xl"
        >
          <div
            ref={carouselRef}
            onScroll={handleScroll}
            className="flex md:grid md:grid-cols-3 gap-3.5 sm:gap-5 overflow-x-auto md:overflow-visible snap-x snap-mandatory scrollbar-none -mx-4 px-4 pb-2 md:mx-0 md:px-0 md:pb-0"
          >
            {DENTISTS.map((dentist, index) => (
              <FlipDentistCard
                key={dentist.id}
                dentist={dentist}
                onSelectDentist={onSelectDentist}
                onActivate={() => setActiveSlide(index)}
              />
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
                    activeSlide === idx ? "w-7 bg-teal-700" : "w-2.5 bg-slate-300"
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
