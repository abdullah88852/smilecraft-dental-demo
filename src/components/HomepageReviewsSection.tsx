"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  Star,
  Quote,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Info,
} from "lucide-react";
import { SAMPLE_PATIENT_REVIEWS } from "@/data/clinicData";

export function HomepageReviewsSection() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const prefersReduced = useReducedMotion();

  const total = SAMPLE_PATIENT_REVIEWS.length;

  const scrollToSlide = (index: number) => {
    const clamped = Math.max(0, Math.min(total - 1, index));
    setActiveSlide(clamped);
    const el = trackRef.current;
    const child = el?.children[clamped] as HTMLElement | undefined;
    if (el && child && el.scrollWidth > el.clientWidth + 4) {
      el.scrollTo({
        left: child.offsetLeft - 14,
        behavior: prefersReduced ? "auto" : "smooth",
      });
    }
  };

  const handleScroll = () => {
    const el = trackRef.current;
    if (!el || el.clientWidth === 0) return;
    const w = el.firstElementChild?.getBoundingClientRect().width ?? 300;
    const idx = Math.round(el.scrollLeft / (w + 16));
    setActiveSlide(Math.max(0, Math.min(total - 1, idx)));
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
      id="reviews"
      aria-labelledby="home-reviews-heading"
      className="py-12 sm:py-16 lg:py-22 bg-slate-50/70 border-b border-slate-200/80 overflow-x-clip"
    >
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-teal-200 text-teal-700 text-xs font-bold uppercase tracking-wider shadow-sm">
              Patient Experience • Sample Demo Feedback
            </span>
            <h2
              id="home-reviews-heading"
              className="text-2xl sm:text-4xl font-extrabold tracking-tight text-navy-900"
            >
              Calm Visits,{" "}
              <span className="font-serif italic font-normal text-teal-600">
                Sample Reflections
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-teal-700 shrink-0" aria-hidden="true" />
              <span>
                Fictional sample UI testimonials for portfolio demonstration only —
                not verified Google ratings or real patient reviews.
              </span>
            </p>
          </div>

          <Link
            href="/reviews"
            className="inline-flex items-center gap-1.5 self-start md:self-auto px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-bold text-navy-900 hover:border-teal-500 transition-colors shrink-0"
          >
            <span>Explore Reviews Page</span>
            <ArrowRight className="w-4 h-4 text-teal-600" aria-hidden="true" />
          </Link>
        </div>

        {/* Swipeable Horizontal Carousel Track */}
        <div
          role="region"
          aria-roledescription="carousel"
          aria-label="Sample patient reviews carousel"
          tabIndex={0}
          onKeyDown={handleKeyDown}
          className="focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-3xl"
        >
          <div
            ref={trackRef}
            onScroll={handleScroll}
            className="flex gap-3.5 sm:gap-5 overflow-x-auto snap-x snap-mandatory scrollbar-none -mx-3.5 px-3.5 pb-2 sm:mx-0 sm:px-0"
          >
            {SAMPLE_PATIENT_REVIEWS.map((rev, idx) => {
              const slideX = prefersReduced ? 0 : idx % 2 === 0 ? -20 : 20;
              return (
                <motion.article
                  key={rev.id}
                  initial={
                    prefersReduced ? false : { opacity: 0, x: slideX, y: 10 }
                  }
                  whileInView={{ opacity: 1, x: 0, y: 0 }}
                  viewport={{ once: true, amount: 0.08 }}
                  transition={{
                    duration: 0.38,
                    delay: Math.min(idx * 0.04, 0.18),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="shrink-0 w-[86%] sm:w-[48%] lg:w-[32%] snap-center rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 p-5 shadow-sm hover:border-teal-500/60 hover:-translate-y-1 transition-all flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className="flex items-center gap-0.5 text-teal-600"
                        aria-label={`Sample UI rating ${rev.rating} of 5`}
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
                      <p className="text-xs sm:text-sm text-slate-700 leading-relaxed line-clamp-4">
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

          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5" role="tablist" aria-label="Review slide indicators">
              {SAMPLE_PATIENT_REVIEWS.map((rev, idx) => (
                <button
                  key={rev.id}
                  type="button"
                  role="tab"
                  aria-selected={activeSlide === idx}
                  aria-label={`View sample review ${idx + 1}`}
                  onClick={() => scrollToSlide(idx)}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    activeSlide === idx
                      ? "w-6 bg-navy-900"
                      : "w-2 bg-slate-300 hover:bg-teal-400"
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous review card"
                onClick={() => scrollToSlide(activeSlide - 1)}
                disabled={activeSlide === 0}
                className="w-8 h-8 rounded-full border border-slate-200 bg-white text-navy-900 flex items-center justify-center disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Next review card"
                onClick={() => scrollToSlide(activeSlide + 1)}
                disabled={activeSlide === total - 1}
                className="w-8 h-8 rounded-full border border-slate-200 bg-white text-navy-900 flex items-center justify-center disabled:opacity-40 cursor-pointer"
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
