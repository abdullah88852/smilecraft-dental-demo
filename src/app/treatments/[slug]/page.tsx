import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Clock,
  HelpCircle,
  Info,
  BookOpen,
} from "lucide-react";
import { TREATMENTS } from "@/data/clinicData";
import { buildPageMetadata } from "@/config/seoConfig";
import { Navbar } from "@/components/Navbar";
import { SiteFooter } from "@/components/SiteFooter";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { BookAppointmentButton } from "@/components/booking/BookAppointmentButton";

interface TreatmentDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return TREATMENTS.map((t) => ({ slug: t.id }));
}

export async function generateMetadata({
  params,
}: TreatmentDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const treatment = TREATMENTS.find((t) => t.id === slug);
  if (!treatment) {
    return buildPageMetadata({
      title: "Treatment Not Found | SmileCraft Dental Studio",
      description: "Requested dental treatment guide was not found.",
      path: `/treatments/${slug}`,
      noIndex: true,
    });
  }

  return buildPageMetadata({
    title: treatment.seoTitle,
    description: treatment.seoDescription,
    path: `/treatments/${treatment.id}`,
    keywords: [
      treatment.name,
      "Dental clinic in Hyderabad",
      "Dentist in Hyderabad",
      "Dental consultation",
    ],
  });
}

export default async function TreatmentDetailPage({
  params,
}: TreatmentDetailPageProps) {
  const { slug } = await params;
  const treatment = TREATMENTS.find((t) => t.id === slug);
  if (!treatment) notFound();

  const related = TREATMENTS.filter((t) => t.id !== treatment.id).slice(0, 3);

  return (
    <div className="min-h-screen flex flex-col bg-white text-navy-900">
      <Navbar />
      <main id="main-content" className="flex-1">
        <article className="py-8 sm:py-14 lg:py-18 bg-gradient-to-b from-slate-50 via-white to-white">
          <div className="max-w-5xl mx-auto px-3.5 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
            {/* Breadcrumb Navigation */}
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-500"
            >
              <Link href="/" className="hover:text-teal-700 transition-colors">
                Home
              </Link>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              <Link
                href="/treatments"
                className="hover:text-teal-700 transition-colors"
              >
                Treatments
              </Link>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="text-navy-900 font-bold">{treatment.name}</span>
            </nav>

            {/* Treatment Hero Split */}
            <header className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center">
              <div className="lg:col-span-6 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold uppercase tracking-wider">
                    {treatment.category}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
                    <Clock
                      className="w-3.5 h-3.5 text-teal-600"
                      aria-hidden="true"
                    />
                    {treatment.typicalDuration}
                  </span>
                </div>

                <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-navy-900 leading-[1.1]">
                  {treatment.name}
                </h1>

                <p className="text-sm sm:text-lg text-slate-600 leading-relaxed">
                  {treatment.overview}
                </p>

                <div className="flex flex-wrap gap-3 pt-1">
                  <BookAppointmentButton
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-navy-900 text-white text-xs sm:text-sm font-bold hover:bg-teal-700 transition-colors cursor-pointer"
                  >
                    <span>Book Appointment</span>
                    <ArrowRight
                      className="w-4 h-4 text-teal-300"
                      aria-hidden="true"
                    />
                  </BookAppointmentButton>
                  <Link
                    href="/treatments"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border border-slate-200 bg-white text-navy-900 text-xs sm:text-sm font-semibold hover:bg-slate-50 transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                    <span>All Treatments</span>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative aspect-[16/10] rounded-2xl sm:rounded-3xl overflow-hidden border border-slate-200 shadow-[0_22px_54px_-22px_rgba(11,31,58,0.24)] bg-slate-100">
                  <Image
                    src={treatment.image}
                    alt={treatment.imageAlt}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                </div>
              </div>
            </header>

            {/* Educational Information + Typical Procedure Overview */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <section
                aria-labelledby="education-heading"
                className="lg:col-span-5 rounded-2xl sm:rounded-3xl bg-slate-50/90 border border-slate-200/80 p-5 sm:p-7 space-y-3"
              >
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-700">
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                  <span>General Educational Information</span>
                </div>
                <h2
                  id="education-heading"
                  className="text-lg sm:text-xl font-extrabold text-navy-900"
                >
                  What {treatment.name} Covers
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {treatment.educationalSummary}
                </p>
              </section>

              <section
                aria-labelledby="walkthrough-heading"
                className="lg:col-span-7 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 p-5 sm:p-7 shadow-sm space-y-4"
              >
                <h2
                  id="walkthrough-heading"
                  className="text-lg sm:text-2xl font-extrabold text-navy-900"
                >
                  Typical Visit &amp; Procedure Overview (Demo)
                </h2>

                <ul className="space-y-3">
                  {treatment.visitSteps.map((step, index) => (
                    <li
                      key={step}
                      className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100"
                    >
                      <CheckCircle2
                        className="w-5 h-5 text-teal-600 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-teal-700 block">
                          Step {index + 1}
                        </span>
                        <span className="text-sm font-medium text-navy-900">
                          {step}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5 text-xs text-amber-950">
                  <Info
                    className="w-4 h-4 text-amber-700 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    General portfolio overview only — not individualized medical
                    advice or a treatment guarantee. Suitability and clinical
                    steps are determined in person by a qualified dentist.
                  </span>
                </div>
              </section>
            </div>

            {/* Treatment-Specific General FAQs */}
            <section
              aria-labelledby="treatment-faqs-heading"
              className="rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 p-5 sm:p-7 shadow-sm space-y-4"
            >
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-700">
                <HelpCircle className="w-4 h-4" aria-hidden="true" />
                <span>General FAQs</span>
              </div>
              <h2
                id="treatment-faqs-heading"
                className="text-xl sm:text-2xl font-extrabold text-navy-900"
              >
                Common Questions About {treatment.name}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {treatment.faqs.map((faq) => (
                  <div
                    key={faq.question}
                    className="rounded-2xl bg-slate-50 border border-slate-200/70 p-4 space-y-1.5"
                  >
                    <h3 className="text-sm font-bold text-navy-900">
                      {faq.question}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Related Internal Links */}
            <section
              aria-labelledby="related-treatments-heading"
              className="pt-2 space-y-4"
            >
              <div className="flex items-center justify-between gap-3">
                <h2
                  id="related-treatments-heading"
                  className="text-lg sm:text-xl font-extrabold text-navy-900"
                >
                  Related Dental Treatments
                </h2>
                <Link
                  href="/treatments"
                  className="text-xs font-bold text-teal-700 hover:text-navy-900"
                >
                  View all 10 →
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {related.map((item) => (
                  <Link
                    key={item.id}
                    href={`/treatments/${item.id}`}
                    className="group rounded-2xl bg-white border border-slate-200 overflow-hidden hover:border-teal-500 transition-colors"
                  >
                    <div className="relative aspect-[16/9] bg-slate-100 overflow-hidden">
                      <Image
                        src={item.image}
                        alt={item.imageAlt}
                        fill
                        sizes="(max-width: 640px) 100vw, 33vw"
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-4">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                        {item.category}
                      </p>
                      <p className="text-sm font-bold text-navy-900 mt-1">
                        {item.name}
                      </p>
                      <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                        {item.shortDescription}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          </div>
        </article>
      </main>
      <SiteFooter />
      <FloatingWhatsApp />
    </div>
  );
}
