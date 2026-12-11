"use client";

import type { ReactNode } from "react";
import { useDemoClinic } from "@/context/DemoClinicContext";

interface BookAppointmentButtonProps {
  preferredDentistId?: string;
  className?: string;
  onAfterTrigger?: () => void;
  children?: ReactNode;
  ariaLabel?: string;
}

export function BookAppointmentButton({
  preferredDentistId,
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
        openBookingModal(preferredDentistId);
      }}
      className={className}
    >
      {children ?? "Book Appointment"}
    </button>
  );
}
