import Link from "next/link";
import { ArrowLeft, CalendarCheck } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { SiteFooter } from "@/components/SiteFooter";
import { BookAppointmentButton } from "@/components/booking/BookAppointmentButton";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-navy-900">
      <Navbar />
      <main
        id="main-content"
        className="flex-1 flex items-center justify-center px-4 py-16 bg-mint-50"
      >
        <div className="max-w-lg w-full text-center space-y-5 rounded-2xl bg-white border border-slate-200 p-6 sm:p-10 shadow-sm">
          <span className="inline-block px-3 py-1 rounded-full bg-mint-100 text-teal-800 text-sm font-semibold">
            404 · Page not found
          </span>

          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-navy-900">
            We could not find that page
          </h1>

          <p className="text-base text-slate-600 leading-relaxed">
            The link may have moved. Use the shortcuts below to return home or
            request a visit.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
            <Link
              href="/"
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-navy-900 text-white text-base font-semibold hover:bg-teal-700 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to home</span>
            </Link>

            <BookAppointmentButton
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-teal-700 text-white text-base font-semibold hover:bg-navy-900 transition-colors cursor-pointer"
            >
              <CalendarCheck className="w-4 h-4" aria-hidden="true" />
              <span>Book appointment</span>
            </BookAppointmentButton>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
