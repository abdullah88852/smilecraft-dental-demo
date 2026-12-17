import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Compass,
  HeartHandshake,
  ShieldPlus,
  CheckCircle2,
} from "lucide-react";
import { buildPageMetadata, SEO_PAGES } from "@/config/seoConfig";
import { Navbar } from "@/components/Navbar";
import { WhyChooseUsSection } from "@/components/WhyChooseUsSection";
import { SiteFooter } from "@/components/SiteFooter";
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
        <section className="bg-mint-50 border-b border-slate-200/80 py-10 sm:py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-sm font-medium text-slate-600"
            >
              <Link href="/" className="hover:text-teal-700 transition-colors">
                Home
              </Link>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
              <span className="text-navy-900 font-semibold">About Us</span>
            </nav>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-6 space-y-4">
                <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-navy-900 leading-[1.12]">
                  Design-led dentistry built around calm conversation
                </h1>
                <p className="text-slate-600 text-base sm:text-lg leading-relaxed">
                  SmileCraft Dental Studio is a Hyderabad dental clinic demo showing
                  clear care explanations, visible sterilization protocols, and warm
                  patient hospitality.
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <BookAppointmentButton
                    className="min-h-[48px] inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-700 text-white text-base font-semibold hover:bg-navy-900 transition-colors cursor-pointer"
                  >
                    <span>Book appointment</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </BookAppointmentButton>
                  <Link
                    href="/team"
                    className="min-h-[48px] inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-300 bg-white text-navy-900 text-base font-medium hover:bg-mint-50 transition-colors"
                  >
                    <span>Meet our team</span>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative aspect-[16/10] rounded-2xl overflow-hidden border border-slate-200/90 bg-stone-100">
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
        <section className="py-10 sm:py-14 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold text-navy-900">
                Philosophy and care values
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                Three guiding principles anchor every interaction—from first
                inquiry through preventive follow-ups.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 overflow-x-clip">
              {MISSION_VALUES.map((val, idx) => {
                const Icon = val.icon;
                return (
                  <RevealItem key={val.title} index={idx} direction="bottom">
                    <article className="h-full rounded-2xl bg-mint-50 border border-slate-200 p-5 sm:p-6 space-y-3">
                      <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center">
                        <Icon className="w-5 h-5 text-teal-700" aria-hidden="true" />
                      </div>
                      <h3 className="text-lg font-bold text-navy-900">
                        {val.title}
                      </h3>
                      <p className="text-base text-slate-600 leading-relaxed">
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
        <section className="py-10 sm:py-14 bg-mint-50/70 border-y border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 grid grid-cols-2 gap-3 sm:gap-4">
              <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-slate-200 col-span-2 bg-white">
                <Image
                  src="/images/about-studio.jpg"
                  alt="Modern sunlit dental treatment suite with ergonomic dental chair and teal ambiance (demo scene)"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="relative aspect-[16/10] rounded-2xl overflow-hidden border border-slate-200 bg-white">
                <Image
                  src="/images/gallery-sterilization.jpg"
                  alt="Autoclave sterilization unit with sealed pouches (demo equipment visual)"
                  fill
                  sizes="(max-width: 1024px) 50vw, 25vw"
                  className="object-cover"
                />
              </div>
              <div className="relative aspect-[16/10] rounded-2xl overflow-hidden border border-slate-200 bg-white">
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
              <h2 className="text-2xl sm:text-3xl font-bold text-navy-900 leading-tight">
                Spaces crafted for peace of mind
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                Thoughtful studio layouts replace clinical noise with soft
                daylight, ergonomic suites, and transparent sterilization workflows.
              </p>

              <ul className="space-y-2.5">
                {FACILITY_HIGHLIGHTS.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 p-3.5 rounded-xl bg-white border border-slate-200 text-base font-medium text-navy-900"
                  >
                    <CheckCircle2
                      className="w-5 h-5 text-teal-700 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/gallery"
                  className="min-h-[46px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-slate-300 text-navy-900 text-base font-semibold hover:border-teal-700 transition-colors"
                >
                  <span>Browse gallery</span>
                  <ArrowRight className="w-4 h-4 text-teal-700" aria-hidden="true" />
                </Link>
                <BookAppointmentButton
                  className="min-h-[46px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 text-white text-base font-semibold hover:bg-navy-900 transition-colors cursor-pointer"
                >
                  <span>Book appointment</span>
                </BookAppointmentButton>
              </div>
            </div>
          </div>
        </section>

        <WhyChooseUsSection />
      </main>
      <SiteFooter />
    </div>
  );
}
