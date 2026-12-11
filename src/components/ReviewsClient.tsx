"use client";

import { useState, useRef, type KeyboardEvent } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Star,
  Quote,
  Info,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  MessageSquareQuote,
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
    <section className="py-10 sm:py-14 lg:py-18 bg-white overflow-x-clip">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
        {/* Strict Fictional Reviews Disclosure */}
        <div
          role="note"
          className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-2.5 text-xs sm:text-sm text-amber-950"
        >
          <Info
            className="w-4 h-4 sm:w-5 sm:h-5 text-amber-700 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <span>
            <strong>Fictional Sample Reviews (UI Demo Only):</strong> Every quote
            and sample star display below is fictional placeholder copy created
            to demonstrate layout hierarchy. These are not verified Google
            ratings, review counts, or genuine patient testimonials.
          </span>
        </div>

        {/* Interactive Featured Spotlight Carousel */}
        <div
          tabIndex={0}
          onKeyDown={handleKeyDown}
          aria-label="Featured sample patient review carousel"
          className="rounded-3xl bg-navy-900 text-white p-5 sm:p-10 relative overflow-hidden shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full bg-teal-500/20 blur-3xl"
          />

          <div className="relative space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-teal-400/30 text-teal-300 text-xs font-bold uppercase tracking-wider">
                <MessageSquareQuote className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  Featured Sample Quote ({featuredIndex + 1}/
                  {SAMPLE_PATIENT_REVIEWS.length})
                </span>
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSelectSlide(featuredIndex - 1)}
                  aria-label="Previous sample testimonial"
                  className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectSlide(featuredIndex + 1)}
                  aria-label="Next sample testimonial"
                  className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.blockquote
                key={featured.id}
                initial={prefersReduced ? false : { opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: -14 }}
                transition={{ duration: 0.24 }}
                className="space-y-4 max-w-3xl"
              >
                <div
                  className="flex items-center gap-1 text-teal-300"
                  aria-label={`Sample UI rating ${featured.rating} of 5`}
                >
                  {Array.from({ length: featured.rating }).map((_, idx) => (
                    <Star
                      key={idx}
                      className="w-4 h-4 fill-teal-300"
                      aria-hidden="true"
                    />
                  ))}
                  <span className="ml-2 text-xs font-semibold text-slate-300">
                    {featured.visitTypeDemo}
                  </span>
                </div>

                <p className="text-lg sm:text-2xl font-serif italic text-white leading-relaxed">
                  &ldquo;{featured.quote}&rdquo;
                </p>

                <footer className="text-xs sm:text-sm text-slate-300">
                  <strong className="text-white font-bold">
                    {featured.reviewerName}
                  </strong>{" "}
                  • {featured.treatmentLabel}
                </footer>
              </motion.blockquote>
            </AnimatePresence>

            <div className="flex items-center gap-1.5 pt-1">
              {SAMPLE_PATIENT_REVIEWS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Select quote ${idx + 1}`}
                  onClick={() => handleSelectSlide(idx)}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    idx === featuredIndex
                      ? "w-6 bg-teal-400"
                      : "w-2 bg-white/25 hover:bg-white/50"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Touch-Swipe Carousel on Mobile + Responsive Grid on Tablet/Desktop */}
        <div
          ref={carouselRef}
          onScroll={handleTrackScroll}
          className="flex md:grid md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 overflow-x-auto md:overflow-visible snap-x snap-mandatory scrollbar-none -mx-3.5 px-3.5 pb-2 md:mx-0 md:px-0 md:pb-0"
        >
          {SAMPLE_PATIENT_REVIEWS.map((rev, idx) => {
            const slideX = prefersReduced ? 0 : idx % 2 === 0 ? -20 : 20;
            return (
              <motion.article
                key={rev.id}
                initial={prefersReduced ? false : { opacity: 0, x: slideX, y: 10 }}
                whileInView={{ opacity: 1, x: 0, y: 0 }}
                viewport={{ once: true, amount: 0.08 }}
                transition={{
                  duration: 0.4,
                  delay: Math.min((idx % 3) * 0.06, 0.2),
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="shrink-0 w-[86%] sm:w-[70%] md:w-auto snap-center rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-sm flex flex-col justify-between gap-4 hover:border-teal-500/50 hover:shadow-md transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className="flex items-center gap-0.5 text-teal-600"
                      aria-label={`Sample UI rating ${rev.rating} out of 5`}
                    >
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star
                          key={i}
                          className="w-3.5 h-3.5 fill-teal-600"
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {rev.visitTypeDemo}
                    </span>
                  </div>

                  <div className="flex items-start gap-2">
                    <Quote
                      className="w-4 h-4 text-teal-600 shrink-0 mt-1"
                      aria-hidden="true"
                    />
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {rev.quote}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <p className="text-sm font-extrabold text-navy-900">
                    {rev.reviewerName}
                  </p>
                  <p className="text-xs font-medium text-teal-700">
                    {rev.treatmentLabel}
                  </p>
                </div>
              </motion.article>
            );
          })}
        </div>

        {/* Bottom CTA */}
        <div className="rounded-2xl sm:rounded-3xl bg-slate-50 border border-slate-200/90 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
              Plan Your Visit
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold text-navy-900">
              Request Your Dental Appointment Online
            </h2>
          </div>
          <BookAppointmentButton
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-navy-900 text-white text-xs sm:text-sm font-bold hover:bg-teal-700 transition-colors shrink-0 cursor-pointer"
          >
            <span>Book Appointment</span>
            <ArrowRight className="w-4 h-4 text-teal-300" aria-hidden="true" />
          </BookAppointmentButton>
        </div>
      </div>
    </section>
  );
}
