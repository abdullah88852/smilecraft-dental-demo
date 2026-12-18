"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Baby,
  Clock,
  Layers,
  ScanFace,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  NEED_SELECTOR_OPTIONS,
  TREATMENTS,
  type NeedSelectorOption,
} from "@/data/clinicData";
import { BookAppointmentButton } from "./booking/BookAppointmentButton";

function NeedIcon({
  name,
  active,
}: {
  name: NeedSelectorOption["iconName"];
  active: boolean;
}) {
  const cls = `w-6 h-6 ${active ? "text-white" : "text-teal-700"}`;
  switch (name) {
    case "ShieldCheck":
      return <ShieldCheck className={cls} aria-hidden="true" />;
    case "Sparkles":
      return <Sparkles className={cls} aria-hidden="true" />;
    case "ScanFace":
      return <ScanFace className={cls} aria-hidden="true" />;
    case "Layers":
      return <Layers className={cls} aria-hidden="true" />;
    case "Baby":
      return <Baby className={cls} aria-hidden="true" />;
  }
}

export function NeedSelectorSection() {
  const [selectedId, setSelectedId] = useState<string>(NEED_SELECTOR_OPTIONS[0].id);
  const prefersReduced = useReducedMotion();

  const selectedOption =
    NEED_SELECTOR_OPTIONS.find((item) => item.id === selectedId) ??
    NEED_SELECTOR_OPTIONS[0];

  const matchedTreatment =
    TREATMENTS.find((t) => t.id === selectedOption.treatmentId) ?? TREATMENTS[0];

  return (
    <section
      id="needs"
      aria-labelledby="needs-heading"
      className="py-10 sm:py-14 bg-white border-b border-slate-200/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="space-y-1.5 max-w-2xl">
          <h2
            id="needs-heading"
            className="text-2xl sm:text-3xl font-bold text-navy-900"
          >
            What do you need help with?
          </h2>
          <p className="text-base text-slate-600">
            Tap a common visit reason to view the related treatment guide before booking.
          </p>
        </div>

        {/* 2 per row on mobile, 5 per row on desktop; crisp 44px+ tiles */}
        <div
          role="radiogroup"
          aria-label="Choose a dental need"
          className="grid grid-cols-2 md:grid-cols-5 gap-3"
        >
          {NEED_SELECTOR_OPTIONS.map((option, idx) => {
            const active = option.id === selectedId;
            const spanLastOnMobile = idx === NEED_SELECTOR_OPTIONS.length - 1;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setSelectedId(option.id)}
                className={`group min-h-[88px] rounded-2xl border p-3.5 text-left flex flex-col justify-between gap-2.5 transition-all duration-200 ease-out cursor-pointer ${
                  spanLastOnMobile ? "col-span-2 md:col-span-1" : ""
                } ${
                  prefersReduced
                    ? ""
                    : "hover:-translate-y-[6px] active:-translate-y-[4px] active:scale-[0.99]"
                } ${
                  active
                    ? "bg-mint-100 border-teal-700 ring-2 ring-teal-700/80 shadow-[0_12px_24px_-10px_rgba(15,118,110,0.28)]"
                    : "bg-white border-slate-200 hover:border-teal-600 hover:bg-mint-50 hover:shadow-[0_12px_24px_-10px_rgba(15,118,110,0.22)] active:bg-mint-50 active:border-teal-700 active:shadow-[0_10px_20px_-8px_rgba(15,118,110,0.22)]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200 ease-out ${
                      prefersReduced
                        ? ""
                        : "group-hover:scale-110 group-hover:-rotate-6 group-active:scale-110 group-active:-rotate-6"
                    } ${active ? "bg-teal-700 shadow-sm" : "bg-mint-100"}`}
                  >
                    <NeedIcon name={option.iconName} active={active} />
                  </div>
                  {active && (
                    <span className="px-2 py-0.5 rounded-full bg-teal-700 text-white text-[11px] font-semibold">
                      Selected
                    </span>
                  )}
                </div>
                <div>
                  <span className="block text-base font-bold text-navy-900 leading-snug">
                    {option.label}
                  </span>
                  <span className="block text-sm text-slate-600 leading-snug mt-0.5">
                    {option.shortHint}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Treatment Preview Card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedOption.id}
            initial={prefersReduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="rounded-2xl bg-mint-50 border border-teal-200/80 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5"
          >
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-marigold-400" aria-hidden="true" />
                <span className="text-sm font-semibold text-teal-800">
                  Related treatment: {matchedTreatment.name}
                </span>
              </div>
              <p className="text-base text-navy-900 leading-relaxed">
                {selectedOption.nonDiagnosticNote}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600 pt-0.5">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-teal-700" aria-hidden="true" />
                  {matchedTreatment.typicalDuration}
                </span>
                <span>{matchedTreatment.samplePriceRange}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
              <BookAppointmentButton
                preferredTreatmentId={matchedTreatment.id}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 text-white text-base font-semibold hover:bg-navy-900 transition-colors cursor-pointer"
              >
                <span>Book {matchedTreatment.name}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </BookAppointmentButton>

              <Link
                href={`/treatments/${matchedTreatment.id}`}
                className="min-h-[46px] inline-flex items-center justify-center px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-navy-900 text-base font-medium hover:bg-slate-50 transition-colors"
              >
                Read guide
              </Link>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
