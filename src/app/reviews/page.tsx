import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, MessageSquareQuote } from "lucide-react";
import { buildPageMetadata, SEO_PAGES } from "@/config/seoConfig";
import { Navbar } from "@/components/Navbar";
import { ReviewsClient } from "@/components/ReviewsClient";
import { SiteFooter } from "@/components/SiteFooter";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";

export const metadata: Metadata = buildPageMetadata(SEO_PAGES.reviews);

export default function ReviewsPage() {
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
              <span className="text-navy-900 font-bold">Patient Reviews</span>
            </nav>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold uppercase tracking-wider">
              <MessageSquareQuote className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Patient Experience • Sample Testimonials</span>
            </span>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-navy-900">
              Patient Experience &amp;{" "}
              <span className="font-serif italic font-normal text-teal-600">
                Sample Feedback
              </span>
            </h1>

            <p className="text-slate-600 text-sm sm:text-lg max-w-2xl leading-relaxed">
              Preview how Calm Conversation, Upfront Clarity, and Gentle Care
              feedback cards are presented in the SmileCraft portfolio showcase.
            </p>
          </div>
        </section>

        <ReviewsClient />
      </main>
      <SiteFooter />
      <FloatingWhatsApp />
    </div>
  );
}
