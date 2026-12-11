import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  Ban,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  ShieldCheck,
  ShieldX,
  Stethoscope,
  UserRound,
} from "lucide-react";
import { verifyPublicQrToken } from "@/lib/documents/verificationService";
import { formatTime24To12Ist } from "@/lib/timezone/ist";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Appointment Verification | SmileCraft Dental Studio",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default async function VerifyAppointmentPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const result = await verifyPublicQrToken(token);
  const rec = result.record;

  const badgeConfig = {
    VALID: {
      bg: "bg-teal-50 border-teal-300 text-teal-900",
      icon: CheckCircle2,
      title: "Valid Confirmed Appointment",
    },
    CANCELLED: {
      bg: "bg-rose-50 border-rose-300 text-rose-900",
      icon: Ban,
      title: "Appointment Cancelled",
    },
    REVOKED: {
      bg: "bg-amber-50 border-amber-300 text-amber-950",
      icon: AlertTriangle,
      title: "Document Revoked or Superseded",
    },
    EXPIRED: {
      bg: "bg-slate-100 border-slate-300 text-slate-800",
      icon: Clock,
      title: "Verification Token Expired",
    },
    INVALID: {
      bg: "bg-rose-50 border-rose-300 text-rose-900",
      icon: ShieldX,
      title: "Invalid Confirmation Token",
    },
    UNCONFIGURED: {
      bg: "bg-amber-50 border-amber-300 text-amber-950",
      icon: AlertTriangle,
      title: "Verification Backend Not Configured",
    },
  }[result.outcome];

  const Icon = badgeConfig.icon;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-10">
      <div className="max-w-lg w-full mx-auto space-y-5">
        <div className="text-center space-y-1">
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-teal-700">
            SmileCraft Dental Studio
          </p>
          <h1 className="text-2xl font-extrabold text-navy-900">
            Live Appointment Slip Verification
          </h1>
          <p className="text-xs text-slate-500">
            Server-verified record fetched directly from clinic database
          </p>
        </div>

        <div className="rounded-3xl bg-white border border-slate-200 shadow-sm p-6 space-y-5">
          <div className={`rounded-2xl border p-4 flex items-start gap-3 ${badgeConfig.bg}`}>
            <Icon className="w-6 h-6 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-base font-extrabold">{badgeConfig.title}</p>
              <p className="text-xs leading-relaxed">{result.reason}</p>
            </div>
          </div>

          {rec && result.outcome !== "INVALID" && (
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                <span className="text-slate-500 font-semibold">Booking Reference</span>
                <span className="font-mono text-sm font-extrabold text-navy-900">
                  {rec.bookingRef}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-start gap-2">
                  <UserRound className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-slate-500 block">Patient Name</span>
                    <strong className="text-navy-900">{rec.patientDisplayName}</strong>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <Stethoscope className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-slate-500 block">Assigned Dentist</span>
                    <strong className="text-navy-900">{rec.assignedDentistName}</strong>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <Calendar className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-slate-500 block">Confirmed Date &amp; Time</span>
                    <strong className="text-navy-900">
                      {rec.confirmedDate}
                      {rec.confirmedTimeIst
                        ? ` at ${formatTime24To12Ist(rec.confirmedTimeIst)} IST`
                        : ""}
                    </strong>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-slate-500 block">Token &amp; Status</span>
                    <strong className="text-navy-900">
                      {rec.tokenNumber ? `Token #${rec.tokenNumber} • ` : ""}
                      {rec.appointmentStatus}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <CreditCard className="w-3.5 h-3.5 text-teal-600" />
                  {rec.paymentMode}
                </span>
                <span className="font-mono">
                  {rec.documentNumber ? `${rec.documentNumber} • ` : ""}
                  {rec.verificationCode}
                </span>
              </div>
            </div>
          )}

          <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 text-[11px] text-slate-600 leading-relaxed">
            <strong>Security &amp; Privacy Notice:</strong> Verification displays live
            appointment confirmation data only — phone numbers, age, email, and medical
            records are never exposed publicly. Authenticity is guaranteed by checking
            this token against clinic servers, even if printed/PDF text is altered.
          </div>
        </div>

        <div className="text-center flex items-center justify-center gap-4 text-xs font-semibold">
          <Link href="/" className="text-navy-900 hover:text-teal-700">
            Home
          </Link>
          <span className="text-slate-300">•</span>
          <Link href="/confirmation" className="text-teal-700 hover:text-navy-900">
            Patient Slip Lookup
          </Link>
        </div>
      </div>
    </div>
  );
}
