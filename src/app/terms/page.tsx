import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { SiteFooter } from "@/components/SiteFooter";
import { clinicConfig } from "@/config/clinicConfig";
import { SEO_PAGES, buildPageMetadata } from "@/config/seoConfig";

export const metadata = buildPageMetadata(SEO_PAGES.terms);

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <Navbar />
      <main id="main-content" className="flex-1 pt-28 pb-20">
        <article className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800">
            Clinic Legal Review Draft — {clinicConfig.clinic.name}
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-navy-900">
            Terms and Conditions
          </h1>

          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 leading-relaxed">
            <strong>Notice:</strong> This template is provided for legal and operational review before live clinical deployment and does not constitute legal advice. While the site displays the portfolio Demo status, please submit only fictional demonstration entries.
          </div>

          <section className="space-y-2.5">
            <h2 className="text-xl font-bold text-navy-900">
              1. Appointment Request vs. Confirmed Slot
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Submitting the online booking popup creates an appointment <strong>request</strong> with status <code>PENDING</code> for a requested date and preferred dentist. A request is not a confirmed booking until clinic reception reviews availability, assigns the actual attending dentist, sets an exact IST appointment time and token number, and marks the appointment <code>CONFIRMED</code>.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-xl font-bold text-navy-900">
              2. Appointment Confirmation Slip &amp; Live QR Authenticity
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Downloadable A4 confirmation PDFs are strictly appointment confirmation slips—never medical prescriptions. Authenticity of any slip is determined by scanning or opening its unique verification QR route against live server records via{" "}
              <Link href="/confirmation" className="text-teal-700 font-semibold underline">
                Check Status / Slip
              </Link>
              . If an appointment is rescheduled or cancelled, superseded documents are marked invalid/revoked automatically.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-xl font-bold text-navy-900">
              3. Pay at Clinic Policy
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              No online consultation payment or deposit is collected during online booking. Applicable consultation or treatment charges are discussed and settled directly at clinic reception via accepted clinic payment methods (Cash, UPI, or Card), with a separate official payment receipt issued by clinic staff.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-xl font-bold text-navy-900">
              4. General Dental Education &amp; Non-Diagnostic Boundaries
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Treatment pages, FAQs, and WhatsApp clinic assistant responses provide general educational and administrative clinic information only. They do not establish a doctor-patient diagnosis, prescribe medication, or guarantee treatment outcomes. Patients experiencing severe dental pain, swelling, fever, or trauma should contact a qualified dentist or emergency dental care facility promptly.
            </p>
          </section>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
