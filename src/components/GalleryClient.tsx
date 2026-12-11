"use client";

import { useState, useEffect, useCallback, useRef, type TouchEvent } from "react";
import Image from "next/image";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  X,
  ChevronLeft,
  ChevronRight,
  Expand,
  ArrowRight,
} from "lucide-react";
import {
  GALLERY_ITEMS,
  type GalleryCategory,
  type GalleryItem,
} from "@/data/clinicData";
import { BookAppointmentButton } from "./booking/BookAppointmentButton";

const GALLERY_CATEGORIES: GalleryCategory[] = [
  "All",
  "Clinic Interior",
  "Dental Equipment",
  "Dental Team",
  "Dental Care",
  "Smile Gallery",
];

export function GalleryClient() {
  const [activeCategory, setActiveCategory] = useState<GalleryCategory>("All");
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const prefersReduced = useReducedMotion();

  const filteredItems =
    activeCategory === "All"
      ? GALLERY_ITEMS
      : GALLERY_ITEMS.filter((item) => item.category === activeCategory);

  const currentIndex = lightboxItem
    ? filteredItems.findIndex((i) => i.id === lightboxItem.id)
    : -1;

  const showPrev = useCallback(() => {
    if (currentIndex <= 0) return;
    setLightboxItem(filteredItems[currentIndex - 1]);
  }, [currentIndex, filteredItems]);

  const showNext = useCallback(() => {
    if (currentIndex < 0 || currentIndex >= filteredItems.length - 1) return;
    setLightboxItem(filteredItems[currentIndex + 1]);
  }, [currentIndex, filteredItems]);

  useEffect(() => {
    if (!lightboxItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxItem(null);
      if (e.key === "ArrowLeft") showPrev();
      if (e.key === "ArrowRight") showNext();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxItem, showPrev, showNext]);

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = e.changedTouches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null) return;
    const delta =
      (e.changedTouches[0]?.clientX ?? touchStartXRef.current) -
      touchStartXRef.current;
    touchStartXRef.current = null;
    if (delta > 45) showPrev();
    else if (delta < -45) showNext();
  };

  return (
    <section className="py-10 sm:py-14 lg:py-18 bg-white overflow-x-clip">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Filter gallery by category"
            className="flex flex-wrap gap-1.5 sm:gap-2"
          >
            {GALLERY_CATEGORIES.map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(category)}
                  className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    active
                      ? "bg-navy-900 text-white shadow-sm"
                      : "bg-slate-100 text-slate-700 hover:bg-teal-50 hover:text-teal-800"
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <span className="text-xs font-semibold text-slate-500">
            Showing {filteredItems.length} demo images
          </span>
        </div>

        {/* Responsive Gallery Grid with Alternating Directional Entrances */}
        <motion.div
          layout
          className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4 lg:gap-5"
        >
          <AnimatePresence mode="popLayout">
            {filteredItems.map((item, idx) => {
              const slideX = prefersReduced ? 0 : idx % 2 === 0 ? -20 : 20;
              return (
                <motion.button
                  layout
                  key={item.id}
                  type="button"
                  initial={
                    prefersReduced ? false : { opacity: 0, x: slideX, y: 10 }
                  }
                  whileInView={{ opacity: 1, x: 0, y: 0 }}
                  viewport={{ once: true, amount: 0.08 }}
                  exit={
                    prefersReduced
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 0.96 }
                  }
                  transition={{
                    duration: 0.36,
                    delay: Math.min((idx % 4) * 0.04, 0.16),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  onClick={() => setLightboxItem(item)}
                  aria-label={`Inspect ${item.title} in lightbox`}
                  className="group text-left rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 overflow-hidden shadow-sm hover:border-teal-500/70 hover:shadow-[0_20px_44px_-18px_rgba(11,31,58,0.24)] hover:-translate-y-1 transition-all cursor-pointer flex flex-col"
                >
                  <div className="relative aspect-[16/10] w-full bg-slate-100 overflow-hidden">
                    <Image
                      src={item.image}
                      alt={item.alt}
                      fill
                      sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                      className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-2 right-2 w-7 h-7 rounded-full bg-navy-950/75 backdrop-blur-sm text-white flex items-center justify-center opacity-85 group-hover:opacity-100 group-hover:bg-teal-600 transition-all">
                      <Expand className="w-3.5 h-3.5" aria-hidden="true" />
                    </div>
                  </div>
                  <div className="p-2.5 sm:p-4 space-y-1 flex-1">
                    <span className="inline-block text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-teal-700">
                      {item.category}
                    </span>
                    <h2 className="text-xs sm:text-sm font-bold text-navy-900 leading-snug line-clamp-2">
                      {item.title}
                    </h2>
                  </div>
                </motion.button>
              );
            })}
          </AnimatePresence>
        </motion.div>

        {/* Bottom CTA */}
        <div className="rounded-2xl sm:rounded-3xl bg-navy-900 text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-300">
              Schedule Your Visit
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold">
              Request an Appointment in Seconds
            </h2>
          </div>
          <BookAppointmentButton
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-teal-500 text-navy-950 text-xs sm:text-sm font-bold hover:bg-teal-400 transition-colors shrink-0 cursor-pointer"
          >
            <span>Book Appointment</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </BookAppointmentButton>
        </div>
      </div>

      {/* Accessible Touch-Swipe Lightbox Modal */}
      <AnimatePresence>
        {lightboxItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxItem(null)}
            className="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="lightbox-title"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl rounded-2xl sm:rounded-3xl bg-white overflow-hidden shadow-2xl"
            >
              <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-100 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                    {lightboxItem.category} • Demo Image ({currentIndex + 1} /{" "}
                    {filteredItems.length})
                  </span>
                  <h3
                    id="lightbox-title"
                    className="text-sm sm:text-lg font-extrabold text-navy-900 truncate"
                  >
                    {lightboxItem.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxItem(null)}
                  aria-label="Close lightbox"
                  className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy-900 flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Touch-Swipe Image Stage */}
              <div
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                className="relative aspect-[16/10] bg-slate-900 select-none overflow-hidden"
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={lightboxItem.id}
                    initial={prefersReduced ? false : { opacity: 0.3, scale: 0.99 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0.3 }}
                    transition={{ duration: 0.2 }}
                    className="absolute inset-0"
                  >
                    <Image
                      src={lightboxItem.image}
                      alt={lightboxItem.alt}
                      fill
                      sizes="(max-width: 1024px) 100vw, 896px"
                      className="object-contain"
                    />
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {lightboxItem.caption}
                </p>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                  <button
                    type="button"
                    onClick={showPrev}
                    disabled={currentIndex <= 0}
                    aria-label="Previous gallery image"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-navy-900 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    onClick={showNext}
                    disabled={
                      currentIndex < 0 ||
                      currentIndex >= filteredItems.length - 1
                    }
                    aria-label="Next gallery image"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-navy-900 disabled:opacity-40 cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
