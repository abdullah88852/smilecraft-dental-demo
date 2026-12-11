"use client";

import { MotionConfig } from "framer-motion";
import { Navbar } from "@/components/Navbar";
import { SiteFooter } from "@/components/SiteFooter";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { AppointmentBookingFlow } from "./AppointmentBookingFlow";

export function BookingPageShell() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-white text-navy-900">
        <Navbar />
        <main id="main-content" className="flex-1">
          <AppointmentBookingFlow />
        </main>
        <SiteFooter />
        <FloatingWhatsApp />
      </div>
    </MotionConfig>
  );
}
