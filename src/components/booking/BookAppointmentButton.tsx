"use client";

import type { ReactNode } from "react";
import { useDemoClinic } from "@/context/DemoClinicContext";

interface BookAppointmentButtonProps {
  preferredDentistId?: string;
  preferredTreatmentId?: string;
  className?: string;
  onAfterTrigger?: () => void;
  children?: ReactNode;
  ariaLabel?: string;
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

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onClick={() => {
        onAfterTrigger?.();
        openBookingModal(preferredDentistId, preferredTreatmentId);
      }}
      className={className}
    >
      {children ?? "Book appointment"}
    </button>
  );
}
