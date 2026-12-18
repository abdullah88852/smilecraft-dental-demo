"use client";

import { useEffect, useRef, useState, type TouchEvent } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, Star } from "lucide-react";
import { SAMPLE_PATIENT_REVIEWS } from "@/data/clinicData";

export function HomepageReviewsSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [hovered, setHovered] = useState(false);
  const [touched, setTouched] = useState(false);
  const [focused, setFocused] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);

  const touchStartXRef = useRef<number | null>(null);
  const prefersReduced = useReducedMotion();

  const reviews = SAMPLE_PATIENT_REVIEWS;
  const total = reviews.length;
  const current = reviews[activeIndex] ?? reviews[0];

  useEffect(() => {
    const onVisibility = () => setTabHidden(document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const isPaused = Boolean(prefersReduced) || hovered || touched || focused || tabHidden;

  useEffect(() => {
    if (isPaused || total <= 1) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setActiveIndex((i) => (i + 1) % total);
    }, 3500);
    return () => window.clearInterval(timer);
  }, [isPaused, total]);

  const prev = () => {
    setDirection(-1);
    setActiveIndex((i) => (i - 1 + total) % total);
  };

  const next = () => {
    setDirection(1);
    setActiveIndex((i) => (i + 1) % total);
  };

  const goToIndex = (idx: number) => {
    setDirection(idx >= activeIndex ? 1 : -1);
    setActiveIndex(idx);
  };

  const onTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    setTouched(true);
    touchStartXRef.current = e.changedTouches[0]?.clientX ?? null;
  };

  const onTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    setTouched(false);
    if (touchStartXRef.current === null) return;
    const delta =
      (e.changedTouches[0]?.clientX ?? touchStartXRef.current) -
      touchStartXRef.current;
    touchStartXRef.current = null;
    if (delta > 40) prev();
    else if (delta < -40) next();
  };

  return (
    <section
      id="reviews"
      aria-labelledby="home-reviews-heading"
      className="py-10 sm:py-14 bg-mint-50/70 border-b border-slate-200/80"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <h2
              id="home-reviews-heading"
              className="text-2xl sm:text-3xl font-bold text-navy-900"
            >
              Sample patient reviews
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Clearly marked sample testimonials (demo content only, not verified clinic ratings).
            </p>
          </div>

          <Link
            href="/reviews"
            className="inline-flex items-center gap-1.5 min-h-[44px] text-base font-semibold text-teal-700 hover:text-navy-900 transition-colors shrink-0"
          >
            <span>All sample reviews</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Auto-advancing 3.5s carousel; pauses on hover, touch, focus, hidden tab, or reduced motion */}
        <div
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          onFocusCapture={() => setFocused(true)}
          onBlurCapture={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setFocused(false);
            }
          }}
          role="region"
          aria-roledescription="carousel"
          aria-label="Sample patient reviews"
          className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-7 shadow-sm space-y-5 overflow-hidden"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-mint-100 text-teal-800 text-xs font-semibold">
              Sample review {activeIndex + 1} of {total}
            </span>

            <div className="flex items-center gap-1 text-marigold-400" aria-label="Sample UI display">
              {Array.from({ length: current.rating }).map((_, idx) => (
                <Star
                  key={idx}
                  className="w-4 h-4 fill-marigold-400 text-marigold-400"
                  aria-hidden="true"
                />
              ))}
            </div>
          </div>

          <div className="min-h-[120px] sm:min-h-[104px] flex items-center">
            <AnimatePresence mode="wait" custom={direction}>
              <motion.blockquote
                key={current.id}
                custom={direction}
                initial={
                  prefersReduced
                    ? { opacity: 0 }
                    : { opacity: 0, x: direction * 26 }
                }
                animate={{ opacity: 1, x: 0 }}
                exit={
                  prefersReduced
                    ? { opacity: 0 }
                    : { opacity: 0, x: direction * -26 }
                }
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-3 w-full"
              >
                <p className="text-base sm:text-lg text-navy-900 leading-relaxed">
                  &ldquo;{current.quote}&rdquo;
                </p>
                <footer className="text-sm sm:text-base text-slate-600">
                  <strong className="text-navy-900">{current.reviewerName}</strong> ·{" "}
                  {current.treatmentLabel}
                </footer>
              </motion.blockquote>
            </AnimatePresence>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2" role="tablist" aria-label="Select sample review">
              {reviews.map((rev, idx) => (
                <button
                  key={rev.id}
                  type="button"
                  role="tab"
                  aria-selected={activeIndex === idx}
                  aria-label={`View sample review ${idx + 1}`}
                  onClick={() => goToIndex(idx)}
                  className={`h-2.5 rounded-full transition-all duration-200 cursor-pointer ${
                    activeIndex === idx ? "w-7 bg-teal-700" : "w-2.5 bg-slate-300"
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={prev}
                aria-label="Previous sample review"
                className="w-11 h-11 rounded-xl border border-slate-200 bg-white text-navy-900 hover:bg-mint-50 flex items-center justify-center cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Next sample review"
                className="w-11 h-11 rounded-xl border border-slate-200 bg-white text-navy-900 hover:bg-mint-50 flex items-center justify-center cursor-pointer transition-colors"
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
