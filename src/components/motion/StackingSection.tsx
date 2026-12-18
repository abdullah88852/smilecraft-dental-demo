"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";

interface StackingSectionProps {
  children: ReactNode;
  index: number;
  isLast?: boolean;
  disableDimming?: boolean;
}

function StickyStackFrame({
  children,
  index,
  disableDimming,
}: {
  children: ReactNode;
  index: number;
  disableDimming: boolean;
}) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [isDesktop, setIsDesktop] = useState(true);
  const [stickyTop, setStickyTop] = useState(64);

  useEffect(() => {
    const updateMetrics = () => {
      const desktop = window.innerWidth >= 768;
      setIsDesktop(desktop);

      const el = contentRef.current;
      if (!el) return;
      const vh = window.innerHeight;
      const navOffset = 64;
      const sectionH = el.offsetHeight;

      if (sectionH > vh - navOffset) {
        // Negative sticky top lets the user scroll all the way to the section bottom before pinning
        setStickyTop(Math.round(vh - sectionH - (desktop ? 0 : 60)));
      } else {
        setStickyTop(navOffset);
      }
    };

    updateMetrics();

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => updateMetrics())
        : null;
    if (ro && contentRef.current) {
      ro.observe(contentRef.current);
    }
    window.addEventListener("resize", updateMetrics, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", updateMetrics);
    };
  }, []);

  // Only runs inside StickyStackFrame where `<div ref={wrapperRef}>` always renders
  const { scrollYProgress } = useScroll({
    target: wrapperRef,
    offset: ["start start", "end start"],
  });

  const targetScale = isDesktop ? 0.96 : 0.988;
  const targetDim = !isDesktop || disableDimming ? 0 : 0.14;

  const scale = useTransform(scrollYProgress, [0, 1], [1, targetScale]);
  const dimOpacity = useTransform(scrollYProgress, [0, 1], [0, targetDim]);

  return (
    <div
      ref={wrapperRef}
      className="relative overflow-x-clip"
      style={{ zIndex: index + 1 }}
    >
      <motion.div
        ref={contentRef}
        style={{
          position: "sticky",
          top: `${stickyTop}px`,
          scale,
          transformOrigin: "top center",
        }}
        className="relative bg-white shadow-[0_-6px_24px_rgba(11,31,58,0.06)] will-change-transform"
      >
        {children}
        {isDesktop && !disableDimming && (
          <motion.div
            aria-hidden="true"
            style={{ opacity: dimOpacity }}
            className="pointer-events-none absolute inset-0 bg-navy-950"
          />
        )}
      </motion.div>
    </div>
  );
}

/**
 * Sticky scroll-stacking wrapper:
 * - Short sections stick near navbar (top: 64px) while the next section slides over them.
 * - Tall sections dynamically offset sticky `top` so the visitor reads the entire section
 *   before the following section slides over it.
 * - Desktop scales slightly to 0.96 with a subtle dim; mobile uses 0.988 with no dim.
 * - Disabled cleanly under prefers-reduced-motion.
 */
export function StackingSection({
  children,
  index,
  isLast = false,
  disableDimming = false,
}: StackingSectionProps) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced || isLast) {
    return (
      <div className="relative bg-white" style={{ zIndex: index + 1 }}>
        {children}
      </div>
    );
  }

  return (
    <StickyStackFrame index={index} disableDimming={disableDimming}>
      {children}
    </StickyStackFrame>
  );
}
