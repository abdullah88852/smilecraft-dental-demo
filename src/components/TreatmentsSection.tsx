"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Stethoscope,
  Sparkles,
  ShieldCheck,
  SlidersHorizontal,
  Layers,
  Smile,
  Sun,
  Baby,
  Crown,
  ScanFace,
  Clock,
  ArrowUpRight,
} from "lucide-react";
import {
  TREATMENTS,
  type Treatment,
  type TreatmentCategory,
} from "@/data/clinicData";
import { BookAppointmentButton } from "./booking/BookAppointmentButton";

const CATEGORIES: TreatmentCategory[] = [
  "All",
  "Preventive",
  "Restorative",
  "Cosmetic & Alignment",
  "Pediatric",
];

function TreatmentIcon({ name }: { name: Treatment["iconName"] }) {
  const iconClass = "w-3.5 h-3.5 text-teal-700";
  switch (name) {
    case "Stethoscope":
      return <Stethoscope className={iconClass} aria-hidden="true" />;
    case "Sparkles":
      return <Sparkles className={iconClass} aria-hidden="true" />;
    case "ShieldCheck":
      return <ShieldCheck className={iconClass} aria-hidden="true" />;
    case "SlidersHorizontal":
      return <SlidersHorizontal className={iconClass} aria-hidden="true" />;
    case "Layers":
      return <Layers className={iconClass} aria-hidden="true" />;
    case "Smile":
      return <Smile className={iconClass} aria-hidden="true" />;
    case "Sun":
      return <Sun className={iconClass} aria-hidden="true" />;
    case "Baby":
      return <Baby className={iconClass} aria-hidden="true" />;
    case "Crown":
      return <Crown className={iconClass} aria-hidden="true" />;
    case "ScanFace":
      return <ScanFace className={iconClass} aria-hidden="true" />;
  }
}

export function TreatmentsSection({
  compactHeading = false,
}: {
  compactHeading?: boolean;
}) {
  const [activeCategory, setActiveCategory] = useState<TreatmentCategory>("All");
  const prefersReduced = useReducedMotion();

  const filteredTreatments =
    activeCategory === "All"
      ? TREATMENTS
      : TREATMENTS.filter((item) => item.category === activeCategory);

  return (
    <section
      id="treatments"
      aria-labelledby="treatments-heading"
      className="py-12 sm:py-16 lg:py-24 bg-white overflow-x-clip"
    >
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
        {/* Header & Category Filter */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 sm:gap-8 mb-7 sm:mb-10">
          {compactHeading ? (
            <h2 id="treatments-heading" className="sr-only">
              Browse All Dental Treatments
            </h2>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.08 }}
              transition={{ duration: 0.4 }}
              className="max-w-2xl space-y-2.5 sm:space-y-3"
            >
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-700 text-xs font-bold uppercase tracking-wider">
                Dental Treatments
              </span>
              <h2
                id="treatments-heading"
                className="text-2xl sm:text-4xl font-extrabold tracking-tight text-navy-900"
              >
                Comprehensive Care Under{" "}
                <span className="font-serif italic font-normal text-teal-600">
                  One Calm Roof
                </span>
              </h2>
              <p className="text-slate-600 text-sm sm:text-lg">
                Explore all ten dental consultation areas. Select any card for a
                full step-by-step guide or jump directly to booking.
              </p>
            </motion.div>
          )}

          {/* Filter Pills */}
          <div
            role="tablist"
            aria-label="Filter treatments by category"
            className="flex flex-wrap gap-1.5 sm:gap-2"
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
                  className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    isActive
                      ? "bg-navy-900 text-white shadow-sm"
                      : "bg-slate-100 text-slate-700 hover:bg-teal-50 hover:text-teal-800"
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {/* 10 Treatment Cards — Mobile 2 cols, Tablet 3 cols, Desktop 4 cols */}
        <motion.div
          layout
          className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4 lg:gap-5"
        >
          <AnimatePresence mode="popLayout">
            {filteredTreatments.map((treatment, idx) => {
              const enterX = prefersReduced ? 0 : idx % 2 === 0 ? -22 : 22;
              return (
              <motion.article
                layout
                key={treatment.id}
                initial={prefersReduced ? false : { opacity: 0, x: enterX, y: 10 }}
                whileInView={{ opacity: 1, x: 0, y: 0 }}
                viewport={{ once: true, amount: 0.08 }}
                exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
                transition={{
                  duration: 0.38,
                  delay: Math.min((idx % 4) * 0.05, 0.2),
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="group relative overflow-hidden rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 flex flex-col justify-between hover:border-teal-500/70 hover:shadow-[0_24px_48px_-18px_rgba(13,148,136,0.3)] hover:-translate-y-1.5 transition-all duration-300"
              >
                <div>
                  {/* Treatment-Specific Image Frame */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
                    <Image
                      src={treatment.image}
                      alt={treatment.imageAlt}
                      fill
                      sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-navy-950/35 to-transparent"
                    />
                    <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1 text-[9px] sm:text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/95 backdrop-blur-sm text-navy-900 shadow-sm truncate max-w-full">
                        <TreatmentIcon name={treatment.iconName} />
                        <span className="truncate">{treatment.category}</span>
                      </span>
                    </div>
                  </div>

                  {/* Body */}
                  <div className="p-2.5 sm:p-4 pb-0 sm:pb-0 space-y-1.5">
                    <h3 className="text-xs sm:text-base lg:text-lg font-bold text-navy-900 group-hover:text-teal-700 transition-colors leading-snug">
                      <Link
                        href={`/treatments/${treatment.id}`}
                        className="focus:outline-none"
                      >
                        {treatment.name}
                      </Link>
                    </h3>
                    <p className="text-[11px] sm:text-xs text-slate-600 leading-snug sm:leading-relaxed line-clamp-2 sm:line-clamp-3">
                      {treatment.shortDescription}
                    </p>
                    <p className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-semibold text-slate-500 pt-1 truncate max-w-full">
                      <Clock
                        className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-teal-600 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="truncate">
                        {treatment.typicalDuration}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Actions */}
                <div className="p-2.5 sm:p-4 pt-2.5 mt-2 sm:mt-3 border-t border-slate-100 flex flex-col min-[430px]:flex-row items-stretch min-[430px]:items-center justify-between gap-1.5 sm:gap-2">
                  <Link
                    href={`/treatments/${treatment.id}`}
                    className="inline-flex items-center justify-center gap-1 text-[11px] sm:text-xs font-bold text-slate-700 hover:text-navy-900 rounded-lg px-2 py-1.5 bg-slate-50 sm:bg-transparent hover:bg-slate-100 transition-colors"
                  >
                    <span>Learn More</span>
                    <ArrowUpRight
                      className="w-3 h-3 sm:w-3.5 sm:h-3.5"
                      aria-hidden="true"
                    />
                  </Link>

                  <BookAppointmentButton
                    className="inline-flex items-center justify-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl bg-navy-900 text-white text-[11px] sm:text-xs font-bold hover:bg-teal-700 active:scale-[0.97] transition-all whitespace-nowrap cursor-pointer"
                  >
                    <span className="hidden sm:inline">Book Appointment</span>
                    <span className="sm:hidden">Book</span>
                  </BookAppointmentButton>
                </div>
              </motion.article>
              );
            })}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}
