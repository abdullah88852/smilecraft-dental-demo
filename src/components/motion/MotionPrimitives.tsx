"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";

export type RevealDirection = "alternate" | "paired" | "left" | "right" | "bottom" | "scale";

interface RevealItemProps {
  children: ReactNode;
  index?: number;
  direction?: RevealDirection;
  className?: string;
}

function resolveInitialOffset(
  direction: RevealDirection,
  index: number
): { x?: number; y?: number; scale?: number } {
  switch (direction) {
    case "left":
      return { x: -10, y: 8 };
    case "right":
      return { x: 10, y: 8 };
    case "scale":
      return { scale: 0.98, y: 8 };
    case "bottom":
    case "paired":
    case "alternate":
    default:
      void index;
      return { y: 12 };
  }
}

export function RevealItem({
  children,
  index = 0,
  direction = "bottom",
  className,
}: RevealItemProps) {
  const prefersReduced = useReducedMotion();
  const offset = resolveInitialOffset(direction, index);

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, ...offset }}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{
        duration: 0.36,
        delay: Math.min((index % 4) * 0.045, 0.16),
        ease: [0.22, 1, 0.36, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
