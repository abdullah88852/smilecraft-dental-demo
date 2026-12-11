import Link from "next/link";
import { ArrowLeft, CalendarCheck } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BookAppointmentButton } from "@/components/booking/BookAppointmentButton";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-navy-900">
      <Navbar />
      <main
        id="main-content"
        className="flex-1 flex items-center justify-center px-4 py-20 bg-gradient-to-b from-slate-50 to-white"
      >
        <div className="max-w-lg w-full text-center space-y-6 rounded-3xl bg-white border border-slate-200/90 p-8 sm:p-10 shadow-sm">
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold uppercase tracking-wider">
            404 • Page Not Found
          </span>

          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-navy-900">
            We couldn&apos;t find that{" "}
            <span className="font-serif italic font-normal text-teal-600">
              studio page
            </span>
            .
          </h1>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            The link you followed may have moved or is not part of this
            SmileCraft Dental Studio showcase. Use the shortcuts below to
            continue exploring.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-navy-900 text-white text-sm font-bold hover:bg-teal-700 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to Home</span>
            </Link>

            <Link
              href="/team"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-200 text-navy-900 text-sm font-semibold hover:bg-slate-50 transition-colors"
            >
              <span>Meet Our Team</span>
            </Link>

            <BookAppointmentButton
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 text-sm font-bold hover:bg-teal-100 transition-colors cursor-pointer"
            >
              <CalendarCheck className="w-4 h-4" aria-hidden="true" />
              <span>Book Appointment</span>
            </BookAppointmentButton>
          </div>
        </div>
      </main>
    </div>
  );
}
