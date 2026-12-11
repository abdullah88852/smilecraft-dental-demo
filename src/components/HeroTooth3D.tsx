"use client";

import { useRef } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
} from "framer-motion";
import { Sparkles } from "lucide-react";

/**
 * Lightweight interactive 3D sculpted porcelain & teal tooth element.
 * Responds to pointer movement with spring physics and respects reduced-motion preferences.
 */
export function HeroTooth3D({ compact = false }: { compact?: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const smoothX = useSpring(mouseX, { stiffness: 140, damping: 18 });
  const smoothY = useSpring(mouseY, { stiffness: 140, damping: 18 });

  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-16, 16]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [14, -14]);
  const highlightX = useTransform(smoothX, [-0.5, 0.5], [-12, 12]);
  const highlightY = useTransform(smoothY, [-0.5, 0.5], [-10, 10]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (shouldReduceMotion) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(x);
    mouseY.set(y);
  };

  const handlePointerLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-label="Interactive 3D porcelain tooth emblem"
      className={`relative select-none cursor-grab active:cursor-grabbing ${
        compact ? "w-28 h-28" : "w-40 h-40 sm:w-48 sm:h-48"
      }`}
      style={{ perspective: "900px" }}
    >
      {/* Ambient soft glow */}
      <div
        aria-hidden="true"
        className="absolute inset-3 rounded-full bg-gradient-to-tr from-teal-400/35 via-cyan-200/30 to-white/60 blur-2xl"
      />

      {/* Orbiting subtle ring */}
      <motion.div
        aria-hidden="true"
        animate={shouldReduceMotion ? undefined : { rotate: 360 }}
        transition={
          shouldReduceMotion
            ? undefined
            : { duration: 24, repeat: Infinity, ease: "linear" }
        }
        className="absolute inset-1 rounded-full border border-dashed border-teal-500/35"
      />

      {/* 3D Tilting Card Body */}
      <motion.div
        style={
          shouldReduceMotion
            ? undefined
            : {
                rotateX,
                rotateY,
                transformStyle: "preserve-3d",
              }
        }
        animate={shouldReduceMotion ? undefined : { y: [0, -6, 0] }}
        transition={
          shouldReduceMotion
            ? undefined
            : { duration: 4.5, repeat: Infinity, ease: "easeInOut" }
        }
        className="relative w-full h-full flex items-center justify-center"
      >
        {/* Frosted glass disc behind tooth */}
        <div
          style={{ transform: "translateZ(-14px)" }}
          className={`absolute rounded-3xl bg-white/85 backdrop-blur-md border border-white shadow-[0_20px_50px_-15px_rgba(11,31,58,0.28)] rotate-6 ${
            compact ? "w-24 h-24" : "w-32 h-32 sm:w-36 sm:h-36"
          }`}
        />

        {/* Sculpted Porcelain Tooth SVG */}
        <svg
          viewBox="0 0 160 160"
          className={`relative drop-shadow-[0_18px_28px_rgba(11,31,58,0.22)] ${
            compact ? "w-20 h-20" : "w-28 h-28 sm:w-32 sm:h-32"
          }`}
          style={{ transform: "translateZ(24px)" }}
          role="img"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="toothPorcelain" x1="20%" y1="10%" x2="85%" y2="95%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="48%" stopColor="#F0FDFA" />
              <stop offset="100%" stopColor="#CCFBF1" />
            </linearGradient>
            <linearGradient id="toothRim" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0D9488" stopOpacity="0.35" />
              <stop offset="50%" stopColor="#0B1F3A" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#14B8A6" stopOpacity="0.45" />
            </linearGradient>
            <radialGradient id="toothSpec" cx="35%" cy="28%" r="45%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </radialGradient>
          </defs>

          <path
            d="M52 24C34 24 23 39 26 61C28.5 79 37 104 44.5 130.5C47.2 140 59.5 140.5 63.5 131.5L73.5 108.5C76 102.5 84 102.5 86.5 108.5L96.5 131.5C100.5 140.5 112.8 140 115.5 130.5C123 104 131.5 79 134 61C137 39 126 24 108 24C95.8 24 88.2 31.2 80 31.2C71.8 31.2 64.2 24 52 24Z"
            fill="url(#toothPorcelain)"
            stroke="url(#toothRim)"
            strokeWidth="2.5"
          />

          <path
            d="M52 36C41 36 35 46 37 60C38.5 72 44 92 49.5 112"
            stroke="#FFFFFF"
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.85"
            fill="none"
          />
          <path
            d="M110 38C118 41 122 50 120 63C118 75 113 91 108 109"
            stroke="#99F6E4"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.6"
            fill="none"
          />

          <ellipse cx="58" cy="52" rx="22" ry="15" fill="url(#toothSpec)" />
        </svg>

        {/* Floating Specular Badge */}
        {!compact && (
          <motion.div
            style={
              shouldReduceMotion
                ? { transform: "translateZ(42px)" }
                : {
                    x: highlightX,
                    y: highlightY,
                    transform: "translateZ(42px)",
                  }
            }
            className="absolute -bottom-1 -right-1 sm:bottom-1 sm:right-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-navy-900 text-white text-[11px] font-semibold shadow-lg border border-white/20"
          >
            <Sparkles className="w-3 h-3 text-teal-400" aria-hidden="true" />
            <span>Porcelain Craft</span>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
