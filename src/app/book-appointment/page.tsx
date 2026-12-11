import { Suspense } from "react";
import type { Metadata } from "next";
import { BookingPageShell } from "@/components/booking/BookingPageShell";
import { buildPageMetadata, SEO_PAGES } from "@/config/seoConfig";

export const metadata: Metadata = buildPageMetadata(SEO_PAGES.bookAppointment);

export default function BookAppointmentPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-8 text-sm font-semibold text-navy-900">
          Loading booking experience...
        </div>
      }
    >
      <BookingPageShell />
    </Suspense>
  );
}
