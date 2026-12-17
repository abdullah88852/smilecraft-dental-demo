import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import { buildPageMetadata, SEO_PAGES } from "@/config/seoConfig";
import { Navbar } from "@/components/Navbar";
import { TreatmentsPageClient } from "@/components/seo/TreatmentsPageClient";
import { SiteFooter } from "@/components/SiteFooter";
import { BookAppointmentButton } from "@/components/booking/BookAppointmentButton";

export const metadata: Metadata = buildPageMetadata(SEO_PAGES.treatments);

export default function TreatmentsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-navy-900">
      <Navbar />
      <main id="main-content" className="flex-1">
        <section className="bg-mint-50 border-b border-slate-200/80 py-10 sm:py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-sm font-medium text-slate-600"
            >
              <Link href="/" className="hover:text-teal-700 transition-colors">
                Home
              </Link>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
              <span className="text-navy-900 font-semibold">Treatments</span>
            </nav>

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="space-y-2 max-w-2xl">
                <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-navy-900">
                  Dental treatments &amp; consultations
                </h1>
                <p className="text-slate-600 text-base sm:text-lg leading-relaxed">
                  Explore general check-ups, teeth cleaning, root canal treatment,
                  braces, clear aligners, dental implants, whitening, cosmetic care,
                  pediatric check-ups, and dental crowns.
                </p>
              </div>

              <BookAppointmentButton
                className="min-h-[48px] inline-flex items-center gap-2 self-start lg:self-auto px-5 py-3 rounded-xl bg-teal-700 text-white text-base font-semibold hover:bg-navy-900 transition-colors shrink-0 cursor-pointer"
              >
                <span>Book appointment</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </BookAppointmentButton>
            </div>
          </div>
        </section>

        <TreatmentsPageClient />
      </main>
      <SiteFooter />
    </div>
  );
}
