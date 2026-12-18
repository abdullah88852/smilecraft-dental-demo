"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ArrowRight, Clock } from "lucide-react";
import { TREATMENTS, type TreatmentCategory } from "@/data/clinicData";
import { BookAppointmentButton } from "./booking/BookAppointmentButton";

const CATEGORIES: TreatmentCategory[] = [
  "All",
  "Preventive",
  "Restorative",
  "Cosmetic & Alignment",
  "Pediatric",
];

const POPULAR_TREATMENT_IDS = new Set([
  "teeth-cleaning",
  "root-canal",
  "dental-implants",
  "clear-aligners",
]);

export function TreatmentsSection({
  compactHeading = false,
  featuredOnly = false,
}: {
  compactHeading?: boolean;
  featuredOnly?: boolean;
}) {
  const [activeCategory, setActiveCategory] = useState<TreatmentCategory>("All");
  const prefersReduced = useReducedMotion();

  const displayedTreatments = featuredOnly
    ? TREATMENTS.filter((item) => POPULAR_TREATMENT_IDS.has(item.id))
    : activeCategory === "All"
      ? TREATMENTS
      : TREATMENTS.filter((item) => item.category === activeCategory);

  return (
    <section
      id="treatments"
      aria-labelledby="treatments-heading"
      className="relative py-10 sm:py-14 bg-mint-50/70 border-b border-slate-200/80 overflow-x-clip"
    >
      {/* Slow-moving soft ambient gradient behind glassmorphism treatment cards */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-10 -inset-y-6 opacity-80 animate-gradient-drift"
        style={{
          background:
            "radial-gradient(38% 45% at 18% 30%, rgba(15, 118, 110, 0.14), transparent 70%), radial-gradient(36% 44% at 82% 65%, rgba(242, 184, 75, 0.16), transparent 72%), radial-gradient(40% 50% at 50% 85%, rgba(165, 220, 208, 0.25), transparent 75%)",
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          {compactHeading ? (
            <h2 id="treatments-heading" className="sr-only">
              Browse all dental treatments
            </h2>
          ) : (
            <div className="space-y-1.5 max-w-2xl">
              <h2
                id="treatments-heading"
                className="text-2xl sm:text-3xl font-bold text-navy-900"
              >
                {featuredOnly ? "Popular treatments" : "All dental treatments"}
              </h2>
              <p className="text-base text-slate-600">
                Typical visit duration and clearly marked sample price guides.
              </p>
            </div>
          )}

          {featuredOnly ? (
            <Link
              href="/treatments"
              className="inline-flex items-center justify-center gap-2 self-start md:self-auto min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-base font-semibold text-navy-900 hover:border-teal-700 hover:text-teal-700 transition-colors shrink-0"
            >
              <span>View all ({TREATMENTS.length})</span>
              <ArrowRight className="w-4 h-4 text-teal-700" aria-hidden="true" />
            </Link>
          ) : (
            <div
              role="tablist"
              aria-label="Filter treatments by category"
              className="flex flex-wrap gap-2"
            >
              {CATEGORIES.map((category) => {
                const isActive = activeCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveCategory(category)}
                    className={`min-h-[44px] px-4 py-2 rounded-xl text-sm sm:text-base font-medium transition-colors cursor-pointer ${
                      isActive
                        ? "bg-teal-700 text-white font-semibold"
                        : "bg-white border border-slate-200 text-navy-900 hover:border-teal-700"
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Horizontal cards on mobile (image left, details right); clean grid on desktop */}
        {displayedTreatments.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-base text-slate-600">
            No treatments found in this category.
          </div>
        ) : (
          <motion.div
            layout={!featuredOnly}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            <AnimatePresence mode="popLayout">
              {displayedTreatments.map((treatment, idx) => (
                <motion.article
                  layout={!featuredOnly}
                  key={treatment.id}
                  initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.08 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0 }}
                  transition={{
                    duration: 0.25,
                    delay: Math.min((idx % 4) * 0.04, 0.14),
                  }}
                  className={`group rounded-2xl bg-white/80 md:bg-white/70 backdrop-blur-[6px] md:backdrop-blur-[10px] border border-white/90 ring-1 ring-teal-900/10 overflow-hidden shadow-sm flex flex-row md:flex-col hover:border-teal-700/50 hover:shadow-md transition-all duration-200 ease-out ${
                    prefersReduced ? "" : "hover:-translate-y-1 active:-translate-y-0.5"
                  }`}
                >
                  {/* Image: Left square/tall on mobile, top 16:10 on desktop */}
                  <Link
                    href={`/treatments/${treatment.id}`}
                    className="relative w-28 min-[400px]:w-32 md:w-full aspect-auto md:aspect-[16/10] shrink-0 bg-mint-50 overflow-hidden"
                    tabIndex={-1}
                    aria-hidden="true"
                  >
                    <Image
                      src={treatment.image}
                      alt={treatment.imageAlt}
                      fill
                      sizes="(max-width: 768px) 130px, 25vw"
                      className="object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </Link>

                  {/* Details Right (Mobile) / Bottom (Desktop) */}
                  <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-3 min-w-0">
                    <div className="space-y-1">
                      <h3 className="text-base sm:text-lg font-bold text-navy-900 leading-snug">
                        <Link
                          href={`/treatments/${treatment.id}`}
                          className="hover:text-teal-700 transition-colors"
                        >
                          {treatment.name}
                        </Link>
                      </h3>

                      <p className="text-sm text-slate-600 line-clamp-2">
                        {treatment.shortDescription}
                      </p>

                      <div className="pt-1 space-y-0.5 text-sm text-slate-600">
                        <p className="inline-flex items-center gap-1.5">
                          <Clock
                            className="w-4 h-4 text-teal-700 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{treatment.typicalDuration}</span>
                        </p>
                        <p className="font-medium text-teal-800">
                          {treatment.samplePriceRange}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                      <BookAppointmentButton
                        preferredTreatmentId={treatment.id}
                        className="min-h-[44px] px-3.5 py-2 rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-navy-900 transition-colors cursor-pointer"
                      >
                        Book
                      </BookAppointmentButton>
                      <Link
                        href={`/treatments/${treatment.id}`}
                        className="min-h-[44px] inline-flex items-center px-3 py-2 rounded-xl text-sm font-semibold text-navy-900 hover:bg-mint-50 transition-colors"
                      >
                        Details →
                      </Link>
                    </div>
                  </div>
                </motion.article>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </section>
  );
}
