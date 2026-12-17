"use client";

import { useState, useRef, type KeyboardEvent } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Star,
  Info,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
} from "lucide-react";
import { SAMPLE_PATIENT_REVIEWS } from "@/data/clinicData";
import { BookAppointmentButton } from "./booking/BookAppointmentButton";

export function ReviewsClient() {
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const carouselRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  const featured = SAMPLE_PATIENT_REVIEWS[featuredIndex];

  const handleSelectSlide = (nextIdx: number) => {
    const clamped =
      (nextIdx + SAMPLE_PATIENT_REVIEWS.length) % SAMPLE_PATIENT_REVIEWS.length;
    setFeaturedIndex(clamped);
    const track = carouselRef.current;
    const child = track?.children[clamped] as HTMLElement | undefined;
    if (track && child && track.scrollWidth > track.clientWidth + 4) {
      track.scrollTo({
        left: child.offsetLeft - 14,
        behavior: prefersReduced ? "auto" : "smooth",
      });
    }
  };

  const handleTrackScroll = () => {
    const el = carouselRef.current;
    if (!el || el.clientWidth === 0) return;
    const w = el.firstElementChild?.getBoundingClientRect().width ?? 280;
    const idx = Math.round(el.scrollLeft / (w + 16));
    setFeaturedIndex(
      Math.max(0, Math.min(SAMPLE_PATIENT_REVIEWS.length - 1, idx))
    );
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      handleSelectSlide(featuredIndex - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      handleSelectSlide(featuredIndex + 1);
    }
  };

  return (
    <section className="py-10 sm:py-14 bg-white overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div
          role="note"
          className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-2.5 text-sm sm:text-base text-amber-950"
        >
          <Info
            className="w-5 h-5 text-amber-700 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <span>
            <strong>Sample UI reviews only:</strong> These quotes are fictional
            demo content and are not real clinic testimonials or verified ratings.
          </span>
        </div>

        {/* Spotlight Review Carousel */}
        <div
          tabIndex={0}
          onKeyDown={handleKeyDown}
          aria-label="Featured sample review carousel"
          className="rounded-2xl bg-mint-50 border border-teal-200/80 text-navy-900 p-5 sm:p-8 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
        >
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-semibold text-teal-800">
                Sample quote {featuredIndex + 1} of {SAMPLE_PATIENT_REVIEWS.length}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSelectSlide(featuredIndex - 1)}
                  aria-label="Previous sample review"
                  className="w-11 h-11 rounded-xl border border-slate-200 bg-white hover:border-teal-700 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectSlide(featuredIndex + 1)}
                  aria-label="Next sample review"
                  className="w-11 h-11 rounded-xl border border-slate-200 bg-white hover:border-teal-700 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.blockquote
                key={featured.id}
                initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReduced ? { opacity: 0 } : { opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="space-y-3 max-w-3xl"
              >
                <div
                  className="flex items-center gap-1 text-marigold-400"
                  aria-label={`Sample UI rating ${featured.rating} of 5`}
                >
                  {Array.from({ length: featured.rating }).map((_, idx) => (
                    <Star
                      key={idx}
                      className="w-4 h-4 fill-marigold-400 text-marigold-400"
                      aria-hidden="true"
                    />
                  ))}
                  <span className="ml-2 text-sm text-slate-600">
                    {featured.visitTypeDemo}
                  </span>
                </div>

                <p className="text-lg sm:text-2xl font-medium text-navy-900 leading-relaxed">
                  &ldquo;{featured.quote}&rdquo;
                </p>

                <footer className="text-base text-slate-600">
                  <strong className="text-navy-900 font-bold">
                    {featured.reviewerName}
                  </strong>{" "}
                  · {featured.treatmentLabel}
                </footer>
              </motion.blockquote>
            </AnimatePresence>

            <div className="flex items-center gap-2 pt-1">
              {SAMPLE_PATIENT_REVIEWS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Select quote ${idx + 1}`}
                  onClick={() => handleSelectSlide(idx)}
                  className={`h-2.5 rounded-full transition-all cursor-pointer ${
                    idx === featuredIndex ? "w-7 bg-teal-700" : "w-2.5 bg-slate-300"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* All Sample Cards */}
        <div
          ref={carouselRef}
          onScroll={handleTrackScroll}
          className="flex md:grid md:grid-cols-2 lg:grid-cols-3 gap-4 overflow-x-auto md:overflow-visible snap-x snap-mandatory scrollbar-none -mx-4 px-4 pb-2 md:mx-0 md:px-0 md:pb-0"
        >
          {SAMPLE_PATIENT_REVIEWS.map((rev) => (
            <article
              key={rev.id}
              className="shrink-0 w-[82%] sm:w-[70%] md:w-auto snap-start rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-4 shadow-sm"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div
                    className="flex items-center gap-0.5 text-marigold-400"
                    aria-label={`Sample UI rating ${rev.rating} of 5`}
                  >
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star
                        key={i}
                        className="w-4 h-4 fill-marigold-400 text-marigold-400"
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-mint-100 text-teal-800">
                    Sample review
                  </span>
                </div>

                <p className="text-base text-navy-900 leading-relaxed">
                  &ldquo;{rev.quote}&rdquo;
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <p className="text-base font-bold text-navy-900">
                  {rev.reviewerName}
                </p>
                <p className="text-sm text-teal-700">{rev.treatmentLabel}</p>
              </div>
            </article>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="rounded-2xl bg-mint-100 border border-teal-200/70 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl sm:text-2xl font-bold text-navy-900">
              Ready to plan your visit?
            </h2>
            <p className="text-base text-navy-800">
              Request an appointment online — pay at clinic only.
            </p>
          </div>
          <BookAppointmentButton
            className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-teal-700 text-white text-base font-semibold hover:bg-navy-900 transition-colors shrink-0 cursor-pointer"
          >
            <span>Book appointment</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </BookAppointmentButton>
        </div>
      </div>
    </section>
  );
}
