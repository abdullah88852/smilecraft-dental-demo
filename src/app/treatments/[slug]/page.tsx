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
        <article className="py-8 sm:py-12 bg-mint-50/40">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            {/* Breadcrumb */}
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-slate-600"
            >
              <Link href="/" className="hover:text-teal-700 transition-colors">
                Home
              </Link>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
              <Link
                href="/treatments"
                className="hover:text-teal-700 transition-colors"
              >
                Treatments
              </Link>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
              <span className="text-navy-900 font-semibold">{treatment.name}</span>
            </nav>

            {/* Treatment Hero Split */}
            <header className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center">
              <div className="lg:col-span-6 space-y-4">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="px-3 py-1 rounded-full bg-mint-100 text-teal-800 font-semibold">
                    {treatment.category}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-slate-600">
                    <Clock
                      className="w-4 h-4 text-teal-700"
                      aria-hidden="true"
                    />
                    {treatment.typicalDuration}
                  </span>
                </div>

                <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-navy-900 leading-[1.12]">
                  {treatment.name}
                </h1>

                <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
                  {treatment.overview}
                </p>

                <div className="rounded-xl bg-white border border-teal-200/80 px-4 py-3 text-base font-semibold text-teal-800">
                  {treatment.samplePriceRange}
                </div>

                <div className="flex flex-wrap gap-3 pt-1">
                  <BookAppointmentButton
                    preferredTreatmentId={treatment.id}
                    className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-teal-700 text-white text-base font-semibold hover:bg-navy-900 transition-colors cursor-pointer"
                  >
                    <span>Book {treatment.name}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </BookAppointmentButton>
                  <Link
                    href="/treatments"
                    className="min-h-[48px] inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border border-slate-300 bg-white text-navy-900 text-base font-medium hover:bg-mint-50 transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                    <span>All treatments</span>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative aspect-[16/10] rounded-2xl overflow-hidden border border-slate-200 bg-white">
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

            {/* What it is + Visit steps */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <section
                aria-labelledby="education-heading"
                className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-3"
              >
                <div className="inline-flex items-center gap-2 text-base font-semibold text-teal-700">
                  <BookOpen className="w-5 h-5" aria-hidden="true" />
                  <span>What it covers</span>
                </div>
                <h2
                  id="education-heading"
                  className="text-xl font-bold text-navy-900"
                >
                  About {treatment.name}
                </h2>
                <p className="text-base text-slate-600 leading-relaxed">
                  {treatment.educationalSummary}
                </p>
              </section>

              <section
                aria-labelledby="walkthrough-heading"
                className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4"
              >
                <h2
                  id="walkthrough-heading"
                  className="text-xl sm:text-2xl font-bold text-navy-900"
                >
                  Typical visit steps (Demo)
                </h2>

                <ul className="space-y-2.5">
                  {treatment.visitSteps.map((step, index) => (
                    <li
                      key={step}
                      className="flex items-start gap-3 p-3.5 rounded-xl bg-mint-50 border border-slate-200/70"
                    >
                      <CheckCircle2
                        className="w-5 h-5 text-teal-700 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div>
                        <span className="text-sm font-semibold text-teal-800 block">
                          Step {index + 1}
                        </span>
                        <span className="text-base text-navy-900">{step}</span>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5 text-sm text-amber-950">
                  <Info
                    className="w-4 h-4 text-amber-700 shrink-0 mt-1"
                    aria-hidden="true"
                  />
                  <span>
                    Educational overview only — not individualized medical advice.
                    Suitability and clinical steps are confirmed in person by a
                    qualified dentist.
                  </span>
                </div>
              </section>
            </div>

            {/* FAQs */}
            <section
              aria-labelledby="treatment-faqs-heading"
              className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center gap-2 text-base font-semibold text-teal-700">
                <HelpCircle className="w-5 h-5" aria-hidden="true" />
                <span>Common questions</span>
              </div>
              <h2
                id="treatment-faqs-heading"
                className="text-xl sm:text-2xl font-bold text-navy-900"
              >
                FAQs about {treatment.name}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {treatment.faqs.map((faq) => (
                  <div
                    key={faq.question}
                    className="rounded-xl bg-mint-50 border border-slate-200/80 p-4 space-y-1.5"
                  >
                    <h3 className="text-base font-bold text-navy-900">
                      {faq.question}
                    </h3>
                    <p className="text-base text-slate-600 leading-relaxed">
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
                  className="text-xl font-bold text-navy-900"
                >
                  Other dental treatments
                </h2>
                <Link
                  href="/treatments"
                  className="text-base font-semibold text-teal-700 hover:text-navy-900"
                >
                  View all ({TREATMENTS.length}) →
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {related.map((item) => (
                  <Link
                    key={item.id}
                    href={`/treatments/${item.id}`}
                    className="group rounded-2xl bg-white border border-slate-200 overflow-hidden hover:border-teal-700 transition-colors"
                  >
                    <div className="relative aspect-[16/9] bg-mint-50 overflow-hidden">
                      <Image
                        src={item.image}
                        alt={item.imageAlt}
                        fill
                        sizes="(max-width: 640px) 100vw, 33vw"
                        className="object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>
                    <div className="p-4">
                      <p className="text-sm font-medium text-teal-700">
                        {item.category}
                      </p>
                      <p className="text-base font-bold text-navy-900 mt-0.5">
                        {item.name}
                      </p>
                      <p className="text-sm text-slate-600 mt-1 line-clamp-2">
                        {item.samplePriceRange}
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
    </div>
  );
}
