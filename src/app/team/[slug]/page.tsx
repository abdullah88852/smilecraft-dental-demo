import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BadgeInfo,
  CalendarPlus,
  CheckCircle2,
  ChevronRight,
  Clock,
  Languages,
  ShieldCheck,
} from "lucide-react";
import { DENTISTS, TREATMENTS } from "@/data/clinicData";
import { buildPageMetadata } from "@/config/seoConfig";
import { Navbar } from "@/components/Navbar";
import { SiteFooter } from "@/components/SiteFooter";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { BookAppointmentButton } from "@/components/booking/BookAppointmentButton";

interface TeamProfilePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return DENTISTS.map((d) => ({ slug: d.id }));
}

export async function generateMetadata({
  params,
}: TeamProfilePageProps): Promise<Metadata> {
  const { slug } = await params;
  const dentist = DENTISTS.find((d) => d.id === slug);
  if (!dentist) {
    return buildPageMetadata({
      title: "Clinician Not Found | SmileCraft Dental Studio",
      description: "Requested demo clinician profile was not found.",
      path: `/team/${slug}`,
      noIndex: true,
    });
  }

  return buildPageMetadata({
    title: `${dentist.name} — ${dentist.focusArea} (Demo) | SmileCraft Dental Studio`,
    description: `${dentist.focusArea} fictional portfolio clinician profile for SmileCraft Dental Studio Hyderabad.`,
    path: `/team/${dentist.id}`,
  });
}

export default async function TeamProfilePage({ params }: TeamProfilePageProps) {
  const { slug } = await params;
  const dentist = DENTISTS.find((d) => d.id === slug);
  if (!dentist) notFound();

  const linkedTreatments = TREATMENTS.filter((t) =>
    dentist.associatedTreatmentIds.includes(t.id)
  );
  const peers = DENTISTS.filter((d) => d.id !== dentist.id);

  return (
    <div className="min-h-screen flex flex-col bg-white text-navy-900">
      <Navbar />
      <main id="main-content" className="flex-1 py-8 sm:py-14 lg:py-18 bg-gradient-to-b from-slate-50 via-white to-white">
        <div className="max-w-5xl mx-auto px-3.5 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
          {/* Breadcrumbs */}
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-500"
          >
            <Link href="/" className="hover:text-teal-700 transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <Link href="/team" className="hover:text-teal-700 transition-colors">
              Our Team
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-navy-900 font-bold">{dentist.name}</span>
          </nav>

          {/* Profile Hero Card */}
          <section className="rounded-3xl bg-white border border-slate-200/90 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-12">
            <div className="md:col-span-5 relative aspect-[4/3.6] md:aspect-auto md:min-h-[360px] bg-slate-100">
              <Image
                src={dentist.image}
                alt={dentist.imageAlt}
                fill
                priority
                sizes="(max-width: 768px) 100vw, 40vw"
                className="object-cover object-top"
              />
              <div className="absolute top-3.5 left-3.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-navy-950/90 text-white text-xs font-semibold border border-white/20">
                  <BadgeInfo className="w-3.5 h-3.5 text-teal-300" aria-hidden="true" />
                  <span>{dentist.placeholderTag}</span>
                </span>
              </div>
            </div>

            <div className="md:col-span-7 p-5 sm:p-8 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                  {dentist.focusArea}
                </p>
                <h1 className="text-2xl sm:text-4xl font-extrabold text-navy-900 tracking-tight">
                  {dentist.name}
                </h1>
                <div className="inline-flex items-center gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-600">
                  <ShieldCheck className="w-4 h-4 text-teal-600 shrink-0" aria-hidden="true" />
                  <span>{dentist.credentialsPlaceholder}</span>
                </div>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed pt-1">
                  {dentist.extendedBio}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 rounded-2xl p-4 border border-slate-200/70">
                <div className="flex items-start gap-2">
                  <Languages className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <span className="block text-slate-500 font-medium">Languages</span>
                    <span className="font-bold text-navy-900">
                      {dentist.languages.join(", ")}
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Clock className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <span className="block text-slate-500 font-medium">Sample Hours (Demo)</span>
                    <span className="font-bold text-navy-900">
                      {dentist.consultationHoursDemo}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <BookAppointmentButton
                  preferredDentistId={dentist.id}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-navy-900 text-white text-xs sm:text-sm font-bold hover:bg-teal-700 transition-colors cursor-pointer"
                >
                  <CalendarPlus className="w-4 h-4 text-teal-300" aria-hidden="true" />
                  <span>Book Appointment</span>
                </BookAppointmentButton>
                <Link
                  href="/team"
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl border border-slate-200 text-navy-900 text-xs sm:text-sm font-semibold hover:bg-slate-50 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Back to Team</span>
                </Link>
              </div>
            </div>
          </section>

          {/* Focus Topics + Associated Treatments */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-5 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-sm space-y-4">
              <h2 className="text-lg font-extrabold text-navy-900">
                Clinical Focus Areas (Demo)
              </h2>
              <ul className="space-y-2.5">
                {dentist.clinicalFocusTopics.map((topic) => (
                  <li
                    key={topic}
                    className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs sm:text-sm font-medium text-navy-900"
                  >
                    <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{topic}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="lg:col-span-7 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-sm space-y-4">
              <h2 className="text-lg font-extrabold text-navy-900">
                Associated Consultation Guides
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {linkedTreatments.map((t) => (
                  <Link
                    key={t.id}
                    href={`/treatments/${t.id}`}
                    className="group rounded-2xl border border-slate-200 p-3.5 hover:border-teal-500 transition-colors flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                        {t.category}
                      </p>
                      <p className="text-sm font-bold text-navy-900 group-hover:text-teal-700 truncate">
                        {t.name}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-teal-600 shrink-0" aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </section>
          </div>

          {/* Other Demo Clinicians */}
          <section className="space-y-4">
            <h2 className="text-lg font-extrabold text-navy-900">
              Other Demo Team Members
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {peers.map((p) => (
                <Link
                  key={p.id}
                  href={`/team/${p.id}`}
                  className="rounded-2xl bg-white border border-slate-200 p-4 flex items-center gap-4 hover:border-teal-500 transition-colors"
                >
                  <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                    <Image
                      src={p.image}
                      alt={p.imageAlt}
                      fill
                      sizes="64px"
                      className="object-cover object-top"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700 truncate">
                      {p.focusArea}
                    </p>
                    <p className="text-sm font-extrabold text-navy-900 truncate">
                      {p.name}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      View placeholder profile →
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
      <FloatingWhatsApp />
    </div>
  );
}
