import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Images } from "lucide-react";
import { buildPageMetadata, SEO_PAGES } from "@/config/seoConfig";
import { Navbar } from "@/components/Navbar";
import { GalleryClient } from "@/components/GalleryClient";
import { SiteFooter } from "@/components/SiteFooter";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";

export const metadata: Metadata = buildPageMetadata(SEO_PAGES.gallery);

export default function GalleryPage() {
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
              <span className="text-navy-900 font-bold">Smile Gallery</span>
            </nav>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold uppercase tracking-wider">
              <Images className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Smile &amp; Studio Gallery • Demo Imagery</span>
            </span>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-navy-900">
              Studio Spaces, Equipment &amp;{" "}
              <span className="font-serif italic font-normal text-teal-600">
                Care Preview
              </span>
            </h1>

            <p className="text-slate-600 text-sm sm:text-lg max-w-2xl leading-relaxed">
              Filter by category or tap any frame to open the interactive
              lightbox viewer across clinic interior, dental equipment, team,
              patient experience, and care visuals.
            </p>
          </div>
        </section>

        <GalleryClient />
      </main>
      <SiteFooter />
      <FloatingWhatsApp />
    </div>
  );
}
