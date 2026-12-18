"use client";

import { useState, type PointerEvent, type ReactNode } from "react";
import { useReducedMotion } from "framer-motion";
import { useDemoClinic } from "@/context/DemoClinicContext";

interface BookAppointmentButtonProps {
  preferredDentistId?: string;
  preferredTreatmentId?: string;
  className?: string;
  onAfterTrigger?: () => void;
  children?: ReactNode;
  ariaLabel?: string;
}

interface RippleInstance {
  id: number;
  x: number;
  y: number;
  size: number;
}

export function BookAppointmentButton({
  preferredDentistId,
  preferredTreatmentId,
  className = "",
  onAfterTrigger,
  children,
  ariaLabel,
}: BookAppointmentButtonProps) {
  const { openBookingModal } = useDemoClinic();
  const prefersReduced = useReducedMotion();
  const [ripples, setRipples] = useState<RippleInstance[]>([]);

  const spawnRipple = (x: number, y: number, rect: DOMRect) => {
    if (prefersReduced) return;
    const size = Math.max(rect.width, rect.height, 44);
    const id = Date.now() + Math.random();
    setRipples((prev) => [...prev.slice(-2), { id, x, y, size }]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 520);
  };

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    spawnRipple(e.clientX - rect.left, e.clientY - rect.top, rect);
  };

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onPointerDown={handlePointerDown}
      onClick={(e) => {
        // Keyboard Enter / Space triggers click with detail === 0
        if (e.detail === 0) {
          const rect = e.currentTarget.getBoundingClientRect();
          spawnRipple(rect.width / 2, rect.height / 2, rect);
        }
        // Fire immediately — never delay booking click
        onAfterTrigger?.();
        openBookingModal(preferredDentistId, preferredTreatmentId);
      }}
      className={`relative overflow-hidden transition-transform duration-150 ${
        prefersReduced ? "" : "active:scale-[0.97]"
      } ${className}`}
    >
      {children ?? "Book appointment"}
      {ripples.map((r) => (
        <span
          key={r.id}
          aria-hidden="true"
          style={{
            left: `${r.x}px`,
            top: `${r.y}px`,
            width: `${r.size}px`,
            height: `${r.size}px`,
          }}
          className="pointer-events-none absolute rounded-full bg-white/35 animate-button-ripple"
        />
      ))}
    </button>
  );
}
