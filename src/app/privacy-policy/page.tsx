import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { SiteFooter } from "@/components/SiteFooter";
import { clinicConfig } from "@/config/clinicConfig";
import { SEO_PAGES, buildPageMetadata } from "@/config/seoConfig";

export const metadata = buildPageMetadata(SEO_PAGES.privacyPolicy);

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <Navbar />
      <main id="main-content" className="flex-1 pt-28 pb-20">
        <article className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800">
            Clinic Legal Review Draft — {clinicConfig.clinic.name}
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-navy-900">
            Privacy Policy
          </h1>

          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 leading-relaxed">
            <strong>Notice:</strong> This document is prepared as a structured draft for review by the clinic&apos;s legal counsel prior to production onboarding and does not independently establish statutory or regulatory compliance. While the site remains in portfolio demo mode, only fictional test data should be entered.
          </div>

          <section className="space-y-2.5">
            <h2 className="text-xl font-bold text-navy-900">
              1. Minimum Necessary Information Collected
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              The appointment request popup collects only minimal scheduling contact information: full name, 10-digit Indian mobile number (+91), requested clinic visit date, preferred dentist selection (or &ldquo;Any Available Dentist&rdquo;), and optional email address. Where needed, clinic reception may record patient age or guardian verification details directly at the desk. The online booking form does <strong>not</strong> collect medical histories, clinical diagnoses, dental X-rays, prescriptions, or payment card/UPI PIN credentials.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-xl font-bold text-navy-900">
              2. Separate Communication Consent &amp; Withdrawal
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Transitional appointment updates (booking confirmation and a single reminder 60 minutes before the confirmed appointment time in IST) are recorded separately from optional post-visit follow-up consent. Patients can submit an appointment request without opting into follow-up messages, and may withdraw optional follow-up consent at any time via the{" "}
              <Link href="/confirmation" className="text-teal-700 font-semibold underline">
                Appointment Confirmation Portal
              </Link>{" "}
              or by contacting clinic reception. Withdrawing consent immediately cancels any scheduled follow-up jobs.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-xl font-bold text-navy-900">
              3. Access Controls, Row Level Security &amp; Documents
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              When connected to Supabase PostgreSQL, patient records, payment receipts, and notification logs are protected by Row Level Security (RLS) and server-side role checks restricting dashboard access to authenticated clinic staff (Owner, Administrator, Receptionist, and Dentist). Public appointment verification pages (<code>/verify-appointment/[token]</code>) validate opaque verification tokens server-side and display only minimal confirmation details (first/patient name, assigned dentist, confirmed slot, token number, and live status) without exposing full phone numbers, age, or payment amounts.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-xl font-bold text-navy-900">
              4. WhatsApp &amp; Automated Clinic FAQ Boundaries
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Where configured by an authorised clinic administrator, outbound WhatsApp Business Cloud API messages use pre-approved templates and server-side credentials. The FAQ assistant answers only administrator-approved clinic timing, booking, and service information, enforces non-diagnostic boundaries, supports human reception handoff, and is kept inactive whenever API keys are unconfigured.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-xl font-bold text-navy-900">
              5. Payment at Clinic &amp; Contact Inquiries
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Consultations follow a <strong>Pay at Clinic</strong> model—no online checkout is processed through this website. Contact inquiry forms currently operate as client-side prototypes unless connected to an authorised clinic email/ticketing endpoint. For privacy requests or data updates once onboarded, contact clinic reception directly.
            </p>
          </section>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
