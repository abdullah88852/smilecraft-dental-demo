"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ChevronDown, Search, X, FilterX, ArrowRight } from "lucide-react";
import { FAQS, type FaqCategory } from "@/data/clinicData";

const FAQ_CATEGORIES: Array<"All" | FaqCategory> = [
  "All",
  "Appointments",
  "Dental Treatments",
  "General Dental Care",
  "Clinic Information",
  "Patient Experience",
];

const HOME_FAQ_IDS = new Set(["faq-1", "faq-3", "faq-5", "faq-6", "faq-9"]);

export function FaqSection({
  compactHome = false,
}: {
  compactHome?: boolean;
}) {
  const [openId, setOpenId] = useState<string | null>(FAQS[0].id);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<"All" | FaqCategory>(
    "All"
  );
  const prefersReduced = useReducedMotion();

  const filteredFaqs = useMemo(() => {
    if (compactHome) {
      return FAQS.filter((item) => HOME_FAQ_IDS.has(item.id));
    }
    const q = searchQuery.trim().toLowerCase();
    return FAQS.filter((item) => {
      if (activeCategory !== "All" && item.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, activeCategory, compactHome]);

  const hasFilters =
    !compactHome && (searchQuery.trim() !== "" || activeCategory !== "All");

  if (compactHome) {
    return (
      <section
        id="faqs"
        aria-labelledby="faqs-heading"
        className="py-10 sm:py-14 bg-white border-b border-slate-200/80"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1">
              <h2
                id="faqs-heading"
                className="text-2xl sm:text-3xl font-bold text-navy-900"
              >
                Frequently asked questions
              </h2>
              <p className="text-base text-slate-600">
                Five quick answers before requesting an appointment.
              </p>
            </div>
            <Link
              href="/contact"
              className="inline-flex items-center gap-1.5 min-h-[44px] text-base font-semibold text-teal-700 hover:text-navy-900"
            >
              <span>Ask reception</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="space-y-2.5">
            {filteredFaqs.map((faq) => {
              const isOpen = openId === faq.id;
              return (
                <div
                  key={faq.id}
                  className={`rounded-2xl border transition-colors ${
                    isOpen
                      ? "border-teal-700/60 bg-mint-50"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <h3>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`${faq.id}-panel`}
                      onClick={() => setOpenId(isOpen ? null : faq.id)}
                      className="w-full min-h-[54px] flex items-center justify-between gap-4 px-4 sm:px-5 py-3.5 text-left cursor-pointer"
                    >
                      <span className="text-base font-semibold text-navy-900 leading-snug">
                        {faq.question}
                      </span>
                      <ChevronDown
                        className={`w-5 h-5 text-slate-500 shrink-0 transition-transform duration-200 ${
                          isOpen ? "rotate-180 text-teal-700" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </h3>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={`${faq.id}-panel`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{
                          duration: prefersReduced ? 0.01 : 0.22,
                          ease: "easeInOut",
                        }}
                        className="overflow-hidden"
                      >
                        <p className="px-4 sm:px-5 pb-4 text-base text-slate-600 leading-relaxed">
                          {faq.answer}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="faqs"
      aria-labelledby="faqs-heading"
      className="py-10 sm:py-14 bg-white"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="space-y-1.5">
          <h2
            id="faqs-heading"
            className="text-2xl sm:text-3xl font-bold text-navy-900"
          >
            Helpful answers
          </h2>
          <p className="text-base text-slate-600">
            Search topics across appointments, treatments, and sample clinic hours.
          </p>
        </div>

        <div className="rounded-2xl bg-mint-50 border border-slate-200 p-4 space-y-3.5">
          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search clinic frequently asked questions"
              placeholder="Search FAQs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-slate-300 bg-white pl-10 pr-10 py-2.5 text-base text-navy-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-700"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear FAQ search"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Filter FAQs by category"
            className="flex flex-wrap gap-2"
          >
            {FAQ_CATEGORIES.map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(category)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-teal-700 text-white"
                      : "bg-white text-navy-900 border border-slate-200 hover:border-teal-700"
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {filteredFaqs.length === 0 ? (
          <div
            role="status"
            className="rounded-2xl bg-mint-50 border border-slate-200 p-6 text-center space-y-3"
          >
            <p className="text-base font-bold text-navy-900">
              No matching answers found
            </p>
            <p className="text-base text-slate-600">
              Try another keyword or clear your filters.
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setActiveCategory("All");
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-navy-900 cursor-pointer"
              >
                <FilterX className="w-4 h-4" aria-hidden="true" />
                <span>Reset filters</span>
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredFaqs.map((faq) => {
              const isOpen = openId === faq.id;
              return (
                <div
                  key={faq.id}
                  className={`rounded-2xl border transition-colors ${
                    isOpen
                      ? "border-teal-700/60 bg-mint-50"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <h3>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`${faq.id}-panel`}
                      onClick={() => setOpenId(isOpen ? null : faq.id)}
                      className="w-full min-h-[54px] flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 text-left cursor-pointer"
                    >
                      <span className="text-base font-semibold text-navy-900 leading-snug">
                        {faq.question}
                      </span>
                      <ChevronDown
                        className={`w-5 h-5 text-slate-500 shrink-0 transition-transform duration-200 ${
                          isOpen ? "rotate-180 text-teal-700" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </h3>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={`${faq.id}-panel`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{
                          duration: prefersReduced ? 0.01 : 0.22,
                          ease: "easeInOut",
                        }}
                        className="overflow-hidden"
                      >
                        <p className="px-4 sm:px-5 pb-4 text-base text-slate-600 leading-relaxed">
                          {faq.answer}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
