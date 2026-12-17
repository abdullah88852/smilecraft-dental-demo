import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { buildPageMetadata, SEO_PAGES } from "@/config/seoConfig";
import { Navbar } from "@/components/Navbar";
import { ContactSection } from "@/components/ContactMapFooter";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = buildPageMetadata(SEO_PAGES.contact);

export default function ContactPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-navy-900">
      <Navbar />
      <main id="main-content" className="flex-1">
        <section className="bg-white border-b border-slate-200/80 py-10 sm:py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3.5">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-sm font-medium text-slate-600"
            >
              <Link href="/" className="hover:text-teal-700 transition-colors">
                Home
              </Link>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
              <span className="text-navy-900 font-semibold">Contact Us</span>
            </nav>

            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-navy-900">
              Contact SmileCraft Dental Studio
            </h1>
            <p className="text-slate-600 text-base sm:text-lg max-w-2xl leading-relaxed">
              Review sample Hyderabad clinic hours, map placeholder, and demo
              inquiry form.
            </p>
          </div>
        </section>

        <ContactSection />
      </main>
      <SiteFooter />
    </div>
  );
}
