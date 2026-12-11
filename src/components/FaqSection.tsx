"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ChevronDown, HelpCircle, Search, X, FilterX } from "lucide-react";
import { FAQS, type FaqCategory } from "@/data/clinicData";

const FAQ_CATEGORIES: Array<"All" | FaqCategory> = [
  "All",
  "Appointments",
  "Dental Treatments",
  "General Dental Care",
  "Clinic Information",
  "Patient Experience",
];

export function FaqSection() {
  const [openId, setOpenId] = useState<string | null>(FAQS[0].id);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<"All" | FaqCategory>(
    "All"
  );
  const prefersReduced = useReducedMotion();

  const filteredFaqs = useMemo(() => {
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
  }, [searchQuery, activeCategory]);

  const hasFilters = searchQuery.trim() !== "" || activeCategory !== "All";

  return (
    <section
      id="faqs"
      aria-labelledby="faqs-heading"
      className="py-12 sm:py-16 lg:py-24 bg-white overflow-x-clip"
    >
      <div className="max-w-4xl mx-auto px-3.5 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.08 }}
          transition={{ duration: 0.4 }}
          className="text-center space-y-2.5 sm:space-y-3"
        >
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-700 text-xs font-bold uppercase tracking-wider">
            <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Searchable FAQ Knowledge Base</span>
          </span>
          <h2
            id="faqs-heading"
            className="text-2xl sm:text-4xl font-extrabold tracking-tight text-navy-900"
          >
            Helpful Answers{" "}
            <span className="font-serif italic font-normal text-teal-600">
              Before You Visit
            </span>
          </h2>
          <p className="text-slate-600 text-sm sm:text-lg max-w-2xl mx-auto">
            Search topics across appointments, treatments, general care, clinic
            timings, and patient experience (portfolio demo guidance only).
          </p>
        </motion.div>

        {/* Live Search + Category Filter Bar */}
        <div className="rounded-2xl sm:rounded-3xl bg-slate-50/90 border border-slate-200/80 p-3.5 sm:p-5 space-y-3.5">
          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search clinic frequently asked questions"
              placeholder="Search FAQs (e.g., timings, aligners, reschedule, Hyderabad)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-10 py-2.5 text-xs sm:text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear FAQ search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Filter FAQs by category"
            className="flex flex-wrap gap-1.5"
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
                  className={`px-2.5 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? "bg-navy-900 text-white shadow-sm"
                      : "bg-white text-slate-600 border border-slate-200 hover:border-teal-500 hover:text-teal-800"
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {/* FAQ Results / Empty State */}
        {filteredFaqs.length === 0 ? (
          <div
            role="status"
            className="rounded-2xl sm:rounded-3xl bg-slate-50 border border-slate-200 p-6 sm:p-8 text-center space-y-3"
          >
            <p className="text-sm sm:text-base font-bold text-navy-900">
              No matching FAQ answers found
            </p>
            <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
              Try a different keyword or reset the category filters. You can also
              open the floating Demo FAQ Assistant in the bottom corner.
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setActiveCategory("All");
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-900 text-white text-xs font-bold hover:bg-teal-700 cursor-pointer transition-colors"
              >
                <FilterX className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset FAQ Filters</span>
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2.5 sm:space-y-3">
            {filteredFaqs.map((faq, idx) => {
              const isOpen = openId === faq.id;
              const slideX = prefersReduced ? 0 : idx % 2 === 0 ? -16 : 16;
              return (
                <motion.div
                  key={faq.id}
                  initial={
                    prefersReduced ? false : { opacity: 0, x: slideX, y: 6 }
                  }
                  whileInView={{ opacity: 1, x: 0, y: 0 }}
                  viewport={{ once: true, amount: 0.08 }}
                  transition={{
                    duration: 0.34,
                    delay: Math.min(idx * 0.03, 0.14),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={`rounded-2xl border transition-colors duration-200 ${
                    isOpen
                      ? "border-teal-500/60 bg-teal-50/30 shadow-sm"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <h3>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`${faq.id}-panel`}
                      onClick={() => setOpenId(isOpen ? null : faq.id)}
                      className="w-full flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 text-left cursor-pointer"
                    >
                      <div className="space-y-1 min-w-0">
                        <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-teal-700">
                          {faq.category}
                        </span>
                        <span className="block text-sm sm:text-base font-bold text-navy-900 leading-snug">
                          {faq.question}
                        </span>
                      </div>
                      <motion.span
                        animate={{ rotate: isOpen ? 180 : 0 }}
                        transition={{ duration: 0.22 }}
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                          isOpen
                            ? "bg-teal-600 text-white"
                            : "bg-slate-100 text-navy-900"
                        }`}
                      >
                        <ChevronDown className="w-4 h-4" aria-hidden="true" />
                      </motion.span>
                    </button>
                  </h3>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={`${faq.id}-panel`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.24, ease: "easeInOut" }}
                        className="overflow-hidden"
                      >
                        <p className="px-4 sm:px-6 pb-4 sm:pb-5 text-xs sm:text-base text-slate-600 leading-relaxed">
                          {faq.answer}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
