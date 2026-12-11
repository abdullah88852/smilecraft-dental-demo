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
      return { x: -24, y: 6 };
    case "right":
      return { x: 24, y: 6 };
    case "bottom":
      return { y: 20 };
    case "scale":
      return { scale: 0.96, y: 10 };
    case "paired":
      return Math.floor(index / 2) % 2 === 0
        ? { x: -22, y: 8 }
        : { x: 22, y: 8 };
    case "alternate":
    default:
      return index % 2 === 0 ? { x: -22, y: 8 } : { x: 22, y: 8 };
  }
}

export function RevealItem({
  children,
  index = 0,
  direction = "alternate",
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
      viewport={{ once: true, amount: 0.1 }}
      transition={{
        duration: 0.44,
        delay: Math.min((index % 4) * 0.06, 0.22),
        ease: [0.22, 1, 0.36, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
