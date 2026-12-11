import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChevronRight, Sparkles } from "lucide-react";
import { buildPageMetadata, SEO_PAGES } from "@/config/seoConfig";
import { TREATMENTS } from "@/data/clinicData";
import { Navbar } from "@/components/Navbar";
import { TreatmentsPageClient } from "@/components/seo/TreatmentsPageClient";
import { SiteFooter } from "@/components/SiteFooter";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { BookAppointmentButton } from "@/components/booking/BookAppointmentButton";

export const metadata: Metadata = buildPageMetadata(SEO_PAGES.treatments);

export default function TreatmentsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-navy-900">
      <Navbar />
      <main id="main-content" className="flex-1">
        <section className="bg-slate-50/90 border-b border-slate-200/80 py-10 sm:py-14">
          <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 space-y-4">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-500"
            >
              <Link href="/" className="hover:text-teal-700 transition-colors">
                Home
              </Link>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="text-navy-900 font-bold">Treatments</span>
            </nav>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Dental Treatments • 10 Care Guides</span>
            </span>

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="space-y-2.5 max-w-2xl">
                <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-navy-900">
                  Dental Consultations &amp;{" "}
                  <span className="font-serif italic font-normal text-teal-600">
                    Treatments
                  </span>
                </h1>
                <p className="text-slate-600 text-sm sm:text-lg leading-relaxed">
                  Explore general dentistry, teeth cleaning, root canal treatment,
                  braces, clear aligners, dental implants, teeth whitening, cosmetic
                  dentistry, pediatric care, and dental crowns.
                </p>
              </div>

              <BookAppointmentButton
                className="inline-flex items-center gap-2 self-start lg:self-auto px-5 py-3 rounded-xl bg-navy-900 text-white text-xs sm:text-sm font-bold hover:bg-teal-700 transition-colors shrink-0 cursor-pointer"
              >
                <span>Book Appointment</span>
                <ArrowRight className="w-4 h-4 text-teal-300" aria-hidden="true" />
              </BookAppointmentButton>
            </div>

            <p className="text-xs text-slate-500">
              Showing {TREATMENTS.length} patient treatment guides.
            </p>
          </div>
        </section>

        <TreatmentsPageClient />
      </main>
      <SiteFooter />
      <FloatingWhatsApp />
    </div>
  );
}
