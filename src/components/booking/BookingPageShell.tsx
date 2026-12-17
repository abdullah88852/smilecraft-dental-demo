"use client";

import { MotionConfig } from "framer-motion";
import { Navbar } from "@/components/Navbar";
import { SiteFooter } from "@/components/SiteFooter";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { AppointmentBookingFlow } from "./AppointmentBookingFlow";

export function BookingPageShell() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-mint-50 text-navy-900">
        <Navbar />
        <main id="main-content" className="flex-1 py-8 sm:py-12 px-4 sm:px-6">
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="space-y-2">
              <h1 className="text-2xl sm:text-4xl font-bold text-navy-900">
                Book an appointment
              </h1>
              <p className="text-base text-slate-600">
                Complete three quick steps to send your visit request.
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-7 shadow-sm">
              <AppointmentBookingFlow />
            </div>
          </div>
        </main>
        <SiteFooter />
        <FloatingWhatsApp />
      </div>
    </MotionConfig>
  );
}
