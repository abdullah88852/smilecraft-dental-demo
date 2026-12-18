"use client";

import {
  useState,
  useEffect,
  useCallback,
  useRef,
  type TouchEvent,
} from "react";
import Image from "next/image";
import {
  motion,
  AnimatePresence,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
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

function GalleryCard({
  item,
  onOpen,
}: {
  item: GalleryItem;
  onOpen: (item: GalleryItem) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      aria-label={`Inspect ${item.title} in full-screen view`}
      className="group w-full text-left rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm hover:border-teal-700 hover:shadow-md transition-all duration-200 cursor-pointer flex flex-col"
    >
      <div className="relative aspect-[16/10] w-full bg-mint-50 overflow-hidden">
        <Image
          src={item.image}
          alt={item.alt}
          fill
          loading="lazy"
          sizes="(max-width: 768px) 48vw, 32vw"
          className="object-cover object-center group-hover:scale-[1.03] transition-transform duration-300"
        />
        <div className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/95 text-navy-900 border border-slate-200 flex items-center justify-center">
          <Expand className="w-4 h-4" aria-hidden="true" />
        </div>
      </div>
      <div className="p-3 sm:p-4 space-y-1">
        <span className="inline-block text-xs font-medium text-teal-700">
          {item.category}
        </span>
        <h2 className="text-sm sm:text-base font-bold text-navy-900 leading-snug line-clamp-2">
          {item.title}
        </h2>
      </div>
    </button>
  );
}

function ParallaxColumn({
  items,
  y,
  onOpen,
}: {
  items: GalleryItem[];
  y: MotionValue<number>;
  onOpen: (item: GalleryItem) => void;
}) {
  return (
    <motion.div style={{ y }} className="space-y-3 sm:space-y-5 will-change-transform">
      {items.map((item) => (
        <GalleryCard key={item.id} item={item} onOpen={onOpen} />
      ))}
    </motion.div>
  );
}

function ParallaxGalleryGrid({
  filteredItems,
  prefersReduced,
  onOpen,
}: {
  filteredItems: GalleryItem[];
  prefersReduced: boolean | null;
  onOpen: (item: GalleryItem) => void;
}) {
  const gridContainerRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: gridContainerRef,
    offset: ["start end", "end start"],
  });

  // Opposite-direction scroll columns: Desktop 3 cols (±32px), Mobile 2 cols (smaller ±14px offset)
  const zeroMotion = useTransform(scrollYProgress, [0, 1], [0, 0]);
  const desktopUp = useTransform(scrollYProgress, [0, 1], [24, -32]);
  const desktopDown = useTransform(scrollYProgress, [0, 1], [-24, 32]);
  const mobileUp = useTransform(scrollYProgress, [0, 1], [10, -14]);
  const mobileDown = useTransform(scrollYProgress, [0, 1], [-10, 14]);

  const desktopCols: [GalleryItem[], GalleryItem[], GalleryItem[]] = [[], [], []];
  const mobileCols: [GalleryItem[], GalleryItem[]] = [[], []];
  filteredItems.forEach((item, idx) => {
    desktopCols[idx % 3].push(item);
    mobileCols[idx % 2].push(item);
  });

  return (
    <div ref={gridContainerRef} className="py-4 sm:py-8 overflow-y-clip">
      {/* Desktop 3 columns: Col 1 Up, Col 2 Down, Col 3 Up */}
      <div className="hidden md:grid md:grid-cols-3 gap-5 items-start">
        <ParallaxColumn
          items={desktopCols[0]}
          y={prefersReduced ? zeroMotion : desktopUp}
          onOpen={onOpen}
        />
        <ParallaxColumn
          items={desktopCols[1]}
          y={prefersReduced ? zeroMotion : desktopDown}
          onOpen={onOpen}
        />
        <ParallaxColumn
          items={desktopCols[2]}
          y={prefersReduced ? zeroMotion : desktopUp}
          onOpen={onOpen}
        />
      </div>

      {/* Mobile 2 columns: Col 1 Up, Col 2 Down (smaller offset) */}
      <div className="grid md:hidden grid-cols-2 gap-3 items-start">
        <ParallaxColumn
          items={mobileCols[0]}
          y={prefersReduced ? zeroMotion : mobileUp}
          onOpen={onOpen}
        />
        <ParallaxColumn
          items={mobileCols[1]}
          y={prefersReduced ? zeroMotion : mobileDown}
          onOpen={onOpen}
        />
      </div>
    </div>
  );
}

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
    <section className="py-10 sm:py-14 bg-white overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Filter gallery by category"
            className="flex flex-wrap gap-2"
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
                  className={`min-h-[44px] px-4 py-2 rounded-xl text-sm sm:text-base font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-teal-700 text-white font-semibold"
                      : "bg-mint-50 border border-slate-200 text-navy-900 hover:border-teal-700"
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <span className="text-sm text-slate-600">
            Showing {filteredItems.length} demo images
          </span>
        </div>

        {/* Opposite-Direction Scroll Columns (3 cols desktop, 2 cols mobile) */}
        {filteredItems.length === 0 ? (
          <div className="rounded-2xl bg-mint-50 border border-slate-200 p-8 text-center space-y-3">
            <p className="text-base font-semibold text-navy-900">
              No images in this category yet.
            </p>
            <button
              type="button"
              onClick={() => setActiveCategory("All")}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 text-white text-sm font-semibold cursor-pointer"
            >
              View all images
            </button>
          </div>
        ) : (
          <ParallaxGalleryGrid
            filteredItems={filteredItems}
            prefersReduced={prefersReduced}
            onOpen={setLightboxItem}
          />
        )}

        {/* Bottom CTA */}
        <div className="rounded-2xl bg-mint-100 border border-teal-200/70 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl sm:text-2xl font-bold text-navy-900">
              Request an appointment online
            </h2>
            <p className="text-base text-navy-800">
              Book your visit in three simple steps.
            </p>
          </div>
          <BookAppointmentButton className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-teal-700 text-white text-base font-semibold hover:bg-navy-900 transition-colors shrink-0 cursor-pointer">
            <span>Book appointment</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </BookAppointmentButton>
        </div>
      </div>

      {/* Full-Screen Lightbox Viewer */}
      <AnimatePresence>
        {lightboxItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxItem(null)}
            className="fixed inset-0 z-50 bg-navy-950/90 backdrop-blur-sm flex items-center justify-center p-2 sm:p-6"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="lightbox-title"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl rounded-2xl bg-white overflow-hidden shadow-lg"
            >
              <div className="px-4 sm:px-6 py-3 border-b border-slate-200 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-xs font-medium text-teal-700">
                    {lightboxItem.category} · Demo image ({currentIndex + 1} /{" "}
                    {filteredItems.length})
                  </span>
                  <h3
                    id="lightbox-title"
                    className="text-base sm:text-lg font-bold text-navy-900 truncate"
                  >
                    {lightboxItem.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxItem(null)}
                  aria-label="Close full-screen view"
                  className="w-11 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy-900 flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                className="relative aspect-[16/10] bg-navy-950 select-none overflow-hidden"
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={lightboxItem.id}
                    initial={prefersReduced ? false : { opacity: 0.4 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0.4 }}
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

              <div className="px-4 sm:px-6 py-3.5 bg-mint-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-sm sm:text-base text-navy-900 leading-relaxed">
                  {lightboxItem.caption}
                </p>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                  <button
                    type="button"
                    onClick={showPrev}
                    disabled={currentIndex <= 0}
                    aria-label="Previous gallery image"
                    className="min-h-[44px] inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-navy-900 disabled:opacity-40 cursor-pointer"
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
                    className="min-h-[44px] inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-navy-900 disabled:opacity-40 cursor-pointer"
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
