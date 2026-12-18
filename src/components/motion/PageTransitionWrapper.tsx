"use client";

import { useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";

/**
 * App Router template wrapper (~350ms subtle slide + fade transition).
 * Clears transform once settled so `position: sticky` inside pages works cleanly.
 */
export function PageTransitionWrapper({ children }: { children: ReactNode }) {
  const prefersReduced = useReducedMotion();
  const [settled, setSettled] = useState(false);

  if (settled) {
    return <div>{children}</div>;
  }

  return (
    <motion.div
      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, x: 18 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{
        duration: prefersReduced ? 0.2 : 0.35,
        ease: [0.22, 1, 0.36, 1],
      }}
      onAnimationComplete={() => setSettled(true)}
      className="overflow-x-clip"
    >
      {children}
    </motion.div>
  );
}
