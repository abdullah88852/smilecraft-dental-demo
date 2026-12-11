import Link from "next/link";
import {
  Instagram,
  Facebook,
  Linkedin,
  Youtube,
  CalendarCheck,
  Clock,
  MapPin,
} from "lucide-react";
import {
  clinicConfig,
  isAddressConfigured,
  isEmailConfigured,
  isPhoneConfigured,
} from "@/config/clinicConfig";
import { TREATMENTS } from "@/data/clinicData";
import { BookAppointmentButton } from "./booking/BookAppointmentButton";

export function SiteFooter() {
  const phoneReady = isPhoneConfigured();
  const emailReady = isEmailConfigured();
  const addressReady = isAddressConfigured();

  const socialItems = [
    {
      name: "Instagram",
      url: clinicConfig.social.instagramUrl,
      icon: Instagram,
    },
    {
      name: "Facebook",
      url: clinicConfig.social.facebookUrl,
      icon: Facebook,
    },
    {
      name: "LinkedIn",
      url: clinicConfig.social.linkedinUrl,
      icon: Linkedin,
    },
    {
      name: "YouTube",
      url: clinicConfig.social.youtubeUrl,
      icon: Youtube,
    },
  ];

  return (
    <footer className="bg-navy-950 text-slate-300 pt-10 sm:pt-14 pb-12 sm:pb-16">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-7 sm:gap-10 pb-8 sm:pb-12 border-b border-white/10">
          {/* Logo, Intro & Book CTA */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-400 to-teal-700 flex items-center justify-center text-navy-950 font-extrabold">
                SC
              </div>
              <div>
                <p className="text-base font-bold text-white">
                  {clinicConfig.clinic.name}
                </p>
                <p className="text-xs text-teal-300">
                  {clinicConfig.clinic.city}, {clinicConfig.clinic.region}
                </p>
              </div>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              {clinicConfig.clinic.tagline} Portfolio demonstration only —
              fictional clinic details and browser-local demo data.
            </p>

            <div>
              <BookAppointmentButton
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-500 text-navy-950 text-xs sm:text-sm font-bold hover:bg-teal-400 transition-colors cursor-pointer"
              >
                <CalendarCheck className="w-4 h-4" aria-hidden="true" />
                <span>Book Appointment</span>
              </BookAppointmentButton>
            </div>

            {/* Social Media Placeholders (Configurable) */}
            <div className="pt-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                Social Channels (Pending Verification)
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {socialItems.map((social) => {
                  const Icon = social.icon;
                  const configured = social.url.trim().startsWith("https://");
                  return configured ? (
                    <a
                      key={social.name}
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${social.name} (external link)`}
                      className="w-9 h-9 rounded-xl bg-white/10 hover:bg-teal-600 text-white flex items-center justify-center transition-colors"
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </a>
                  ) : (
                    <span
                      key={social.name}
                      title={`${social.name} URL pending configuration`}
                      aria-label={`${social.name} link pending`}
                      className="w-9 h-9 rounded-xl bg-white/[0.04] border border-white/10 text-slate-500 flex items-center justify-center cursor-not-allowed"
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-white">
              Quick Links
            </p>
            <ul className="grid grid-cols-2 lg:grid-cols-1 gap-x-4 gap-y-2 text-xs sm:text-sm">
              <li>
                <Link href="/" className="hover:text-teal-300 transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="hover:text-teal-300 transition-colors"
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  href="/treatments"
                  className="hover:text-teal-300 transition-colors"
                >
                  Treatments
                </Link>
              </li>
              <li>
                <Link
                  href="/team"
                  className="hover:text-teal-300 transition-colors"
                >
                  Our Team
                </Link>
              </li>
              <li>
                <Link
                  href="/gallery"
                  className="hover:text-teal-300 transition-colors"
                >
                  Smile Gallery
                </Link>
              </li>
              <li>
                <Link
                  href="/reviews"
                  className="hover:text-teal-300 transition-colors"
                >
                  Patient Reviews
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="hover:text-teal-300 transition-colors"
                >
                  Contact Us
                </Link>
              </li>
              <li>
                <Link
                  href="/check-appointment-status"
                  className="hover:text-teal-300 transition-colors"
                >
                  Check Appointment Status
                </Link>
              </li>
              <li>
                <Link
                  href="/confirmation"
                  className="hover:text-teal-300 transition-colors"
                >
                  Check Confirmation Slip
                </Link>
              </li>
              <li>
                <Link
                  href="/demo-admin"
                  rel="nofollow"
                  className="text-teal-300/90 hover:text-teal-200 transition-colors"
                >
                  Demo Admin
                </Link>
              </li>
            </ul>
          </div>

          {/* Treatments Links */}
          <div className="lg:col-span-3 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-white">
              Dental Treatments
            </p>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs sm:text-sm">
              {TREATMENTS.map((t) => (
                <li key={t.id}>
                  <Link
                    href={`/treatments/${t.id}`}
                    className="hover:text-teal-300 transition-colors"
                  >
                    {t.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Info, Opening Hours & Legal */}
          <div className="lg:col-span-3 space-y-4">
            <div className="space-y-2 text-xs sm:text-sm">
              <p className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-teal-400" aria-hidden="true" />
                <span>Clinic Contact</span>
              </p>
              <p className="text-slate-300">
                {addressReady
                  ? clinicConfig.contact.addressLine1
                  : clinicConfig.contact.addressPlaceholder}
                <br />
                {clinicConfig.contact.addressLine2}
              </p>
              <p className="text-slate-300">
                Phone:{" "}
                {phoneReady
                  ? clinicConfig.contact.phoneDisplay
                  : clinicConfig.contact.phonePlaceholder}
              </p>
              <p className="text-slate-300">
                Email:{" "}
                {emailReady
                  ? clinicConfig.contact.email
                  : clinicConfig.contact.emailPlaceholder}
              </p>
            </div>

            <div className="space-y-1.5 text-xs">
              <p className="font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-teal-400" aria-hidden="true" />
                <span>Opening Hours (Demo)</span>
              </p>
              {clinicConfig.contact.hours.map((h) => (
                <p key={h.day} className="text-slate-300">
                  <span className="text-slate-400">{h.day}:</span> {h.time}
                </p>
              ))}
            </div>

            <div className="pt-1 space-y-1.5 text-xs">
              <p className="font-bold uppercase tracking-wider text-white">
                Legal
              </p>
              <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
                <li>
                  <Link
                    href="/privacy-policy"
                    className="hover:text-teal-300 transition-colors"
                  >
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link
                    href="/terms"
                    className="hover:text-teal-300 transition-colors"
                  >
                    Terms &amp; Conditions
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="pt-7 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-300">
          <p className="text-center sm:text-left">
            © {new Date().getFullYear()} {clinicConfig.clinic.name} (Hyderabad,
            India). Portfolio Showcase.
          </p>
          <p className="text-slate-400">
            Payment at Clinic • Local browser scheduling preview
          </p>
        </div>
      </div>
    </footer>
  );
}
