import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Compass,
  HeartHandshake,
  ShieldPlus,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { buildPageMetadata, SEO_PAGES } from "@/config/seoConfig";
import { Navbar } from "@/components/Navbar";
import { WhyChooseUsSection } from "@/components/WhyChooseUsSection";
import { SiteFooter } from "@/components/SiteFooter";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { RevealItem } from "@/components/motion/MotionPrimitives";
import { BookAppointmentButton } from "@/components/booking/BookAppointmentButton";

export const metadata: Metadata = buildPageMetadata(SEO_PAGES.about);

const MISSION_VALUES = [
  {
    title: "Transparency Before Treatment",
    description:
      "Every consultation emphasizes unhurried diagnosis explanation, digital visuals on screen, and written fee estimates prior to any procedure.",
    icon: Compass,
  },
  {
    title: "Calm, Anxious-Friendly Pacing",
    description:
      "Thoughtful lighting, softer acoustics, and respectful step-by-step communication so first-time and nervous visitors feel at ease.",
    icon: HeartHandshake,
  },
  {
    title: "Visible Hygiene Standards",
    description:
      "Structured instrument sterilization zones, autoclaved sealed pouches, and thorough operatory turnover between appointments.",
    icon: ShieldPlus,
  },
];

const FACILITY_HIGHLIGHTS = [
  "Sunlit acoustic-softened reception lounge designed for calm wait times",
  "Private consultation desk for digital X-ray & 3D scan review",
  "Dedicated sterilization bay featuring sealed pouch preparation",
  "Natural-light treatment suites crafted around ergonomic comfort",
];

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-navy-900">
      <Navbar />
      <main id="main-content" className="flex-1">
        {/* Editorial Hero */}
        <section className="bg-gradient-to-b from-slate-50 via-white to-white border-b border-slate-200/80 py-10 sm:py-14 lg:py-18">
          <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-500"
            >
              <Link href="/" className="hover:text-teal-700 transition-colors">
                Home
              </Link>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="text-navy-900 font-bold">About Us</span>
            </nav>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-12 items-center">
              <div className="lg:col-span-6 space-y-4 sm:space-y-5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>About SmileCraft • Hyderabad Showcase</span>
                </span>
                <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-navy-900 leading-[1.1]">
                  Design-Led Dentistry Built Around{" "}
                  <span className="font-serif italic font-normal text-teal-600">
                    Calm Conversation
                  </span>
                  .
                </h1>
                <p className="text-slate-600 text-sm sm:text-lg leading-relaxed">
                  SmileCraft Dental Studio is a portfolio concept illustrating how
                  a contemporary Hyderabad dental practice can blend clinical
                  clarity, visible sterilization protocols, and warm hospitality
                  across every patient touchpoint.
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <BookAppointmentButton
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-navy-900 text-white text-xs sm:text-sm font-bold hover:bg-teal-700 transition-colors shadow-sm cursor-pointer"
                  >
                    <span>Book Appointment</span>
                    <ArrowRight className="w-4 h-4 text-teal-300" aria-hidden="true" />
                  </BookAppointmentButton>
                  <Link
                    href="/team"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-200 bg-white text-navy-900 text-xs sm:text-sm font-semibold hover:bg-slate-50 transition-colors"
                  >
                    <span>Meet Our Team</span>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative aspect-[16/10] rounded-2xl sm:rounded-3xl overflow-hidden border border-slate-200 shadow-[0_24px_60px_-24px_rgba(11,31,58,0.22)]">
                  <Image
                    src="/images/gallery-consult-lounge.jpg"
                    alt="Dentist discussing digital scan findings comfortably at an oak consultation table (demo visual)"
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Philosophy & Core Mission Values */}
        <section className="py-12 sm:py-16 lg:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 space-y-8">
            <div className="max-w-2xl space-y-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
                Philosophy, Mission &amp; Values
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-navy-900">
                How Care Conversations Should Feel
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Three guiding principles anchor every interaction—from first phone
                or online inquiry through preventive follow-ups.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 overflow-x-clip">
              {MISSION_VALUES.map((val, idx) => {
                const Icon = val.icon;
                return (
                  <RevealItem key={val.title} index={idx} direction="alternate">
                    <article className="h-full rounded-2xl sm:rounded-3xl bg-slate-50/90 border border-slate-200/80 p-5 sm:p-6 space-y-3 hover:border-teal-500/50 hover:-translate-y-1 hover:shadow-md transition-all duration-300">
                      <div className="w-11 h-11 rounded-2xl bg-teal-50 border border-teal-100 flex items-center justify-center">
                        <Icon className="w-5 h-5 text-teal-700" aria-hidden="true" />
                      </div>
                      <h3 className="text-lg font-bold text-navy-900">
                        {val.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {val.description}
                      </p>
                    </article>
                  </RevealItem>
                );
              })}
            </div>
          </div>
        </section>

        {/* Studio Environment & Facilities Split Showcase */}
        <section className="py-12 sm:py-16 lg:py-20 bg-slate-50 border-y border-slate-200/80">
          <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 grid grid-cols-2 gap-3 sm:gap-4">
              <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-slate-200 shadow-sm col-span-2">
                <Image
                  src="/images/about-studio.jpg"
                  alt="Modern sunlit dental treatment suite with ergonomic dental chair and teal ambiance (demo scene)"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="relative aspect-[16/10] rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
                <Image
                  src="/images/gallery-sterilization.jpg"
                  alt="Autoclave sterilization unit with sealed pouches (demo equipment visual)"
                  fill
                  sizes="(max-width: 1024px) 50vw, 25vw"
                  className="object-cover"
                />
              </div>
              <div className="relative aspect-[16/10] rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
                <Image
                  src="/images/hero-clinic.jpg"
                  alt="Bright clinic lounge waiting seating (demo interior visual)"
                  fill
                  sizes="(max-width: 1024px) 50vw, 25vw"
                  className="object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-6 space-y-5">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-white border border-teal-200 text-teal-800 text-xs font-bold uppercase tracking-wider">
                Facilities &amp; Patient Experience (Demo Concept)
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-navy-900 leading-tight">
                Spaces Crafted for{" "}
                <span className="font-serif italic font-normal text-teal-600">
                  Peace of Mind
                </span>
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Thoughtful studio layouts help replace clinical noise with soft
                daylight, ergonomic suites, and transparent sterilization workflows.
              </p>

              <ul className="space-y-2.5">
                {FACILITY_HIGHLIGHTS.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 p-3 rounded-2xl bg-white border border-slate-200/80 text-xs sm:text-sm font-medium text-navy-900"
                  >
                    <CheckCircle2
                      className="w-4 h-4 text-teal-600 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/gallery"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white border border-slate-200 text-navy-900 text-xs sm:text-sm font-bold hover:border-teal-500 transition-colors"
                >
                  <span>Browse Smile Gallery</span>
                  <ArrowRight className="w-4 h-4 text-teal-600" aria-hidden="true" />
                </Link>
                <BookAppointmentButton
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-navy-900 text-white text-xs sm:text-sm font-bold hover:bg-teal-700 transition-colors cursor-pointer"
                >
                  <span>Book Appointment</span>
                </BookAppointmentButton>
              </div>
            </div>
          </div>
        </section>

        <WhyChooseUsSection />
      </main>
      <SiteFooter />
      <FloatingWhatsApp />
    </div>
  );
}
