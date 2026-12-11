import type { Metadata } from "next";
import { clinicConfig } from "./clinicConfig";

export interface PageSeoInput {
  title: string;
  description: string;
  path: string;
  keywords?: readonly string[];
  noIndex?: boolean;
}

/**
 * Editable metadata definitions for each section/route.
 * Update copy here without touching page components.
 */
export const SEO_PAGES = {
  home: {
    title:
      "SmileCraft Dental Studio | Dental Clinic Showcase in Hyderabad, India",
    description:
      "Portfolio frontend showcase for SmileCraft Dental Studio in Hyderabad — featuring dental consultations, teeth cleaning, root canal consultation, braces, dental implants, teeth whitening, cosmetic dentistry, and pediatric care.",
    path: "/",
    keywords: [
      "Dental clinic in Hyderabad",
      "Dentist in Hyderabad",
      "Dental consultation",
      "Teeth cleaning",
      "Dental implants",
      "Root canal consultation",
      "SmileCraft Dental Studio",
    ],
  },
  about: {
    title: "About the Clinic | SmileCraft Dental Studio Hyderabad Showcase",
    description:
      "Learn about the SmileCraft Dental Studio care philosophy, sterilization-first workflow, and calm dental studio design concept for Hyderabad.",
    path: "/about",
    keywords: [
      "Dental clinic in Hyderabad",
      "About SmileCraft Dental Studio",
      "Calm dental studio Hyderabad",
    ],
  },
  dentists: {
    title: "Our Team & Dentists (Demo Roster) | SmileCraft Dental Studio Hyderabad",
    description:
      "Preview placeholder dentist profiles and focus areas for general consultation, endodontics, implants, orthodontics, and pediatric dental care in Hyderabad.",
    path: "/team",
    keywords: [
      "Dentist in Hyderabad",
      "Dental consultation Hyderabad",
      "SmileCraft dental team demo",
    ],
  },
  team: {
    title: "Our Team (Demo Clinician Directory) | SmileCraft Dental Studio Hyderabad",
    description:
      "Meet the fictional demo clinician profiles for general dentistry, root canal care, implants, clear aligners, braces, and pediatric check-ups.",
    path: "/team",
    keywords: [
      "Dental team in Hyderabad",
      "Dentist profiles SmileCraft",
      "Dental consultation Hyderabad",
    ],
  },
  gallery: {
    title: "Smile & Studio Gallery (Demo Showcase) | SmileCraft Dental Studio",
    description:
      "Explore licensed demo photography across clinic interior concepts, dental equipment, dental team portraits, patient experience, and dental care.",
    path: "/gallery",
    keywords: [
      "Dental clinic interior showcase",
      "SmileCraft Dental Studio gallery",
      "Hyderabad dental studio concept",
    ],
  },
  reviews: {
    title: "Patient Experience & Sample Reviews (Demo) | SmileCraft Dental Studio",
    description:
      "Browse clearly labeled fictional sample patient testimonials designed to preview studio feedback layouts.",
    path: "/reviews",
    keywords: [
      "Patient feedback demo SmileCraft",
      "Dental studio testimonials showcase",
    ],
  },
  treatments: {
    title: "Dental Treatments & Consultations | SmileCraft Dental Studio Hyderabad",
    description:
      "Explore general dentistry, teeth cleaning, root canal treatment, braces, clear aligners, dental implants, teeth whitening, cosmetic dentistry, pediatric dentistry, and dental crowns.",
    path: "/treatments",
    keywords: [
      "Teeth cleaning",
      "Root canal consultation",
      "Dental implants",
      "Braces consultation Hyderabad",
      "Dental clinic in Hyderabad",
    ],
  },
  contact: {
    title: "Contact & Location Preview | SmileCraft Dental Studio Hyderabad",
    description:
      "Contact details placeholder, interactive inquiry form prototype, and Hyderabad map placeholder for SmileCraft Dental Studio.",
    path: "/contact",
    keywords: [
      "Contact dental clinic in Hyderabad",
      "Dental consultation Hyderabad",
      "SmileCraft Dental Studio contact",
    ],
  },
  bookAppointment: {
    title:
      "Book Appointment | SmileCraft Dental Studio Hyderabad",
    description:
      "Request an appointment at SmileCraft Dental Studio by selecting your preferred dentist or any available dentist, requested date, and patient details. Payment at clinic only.",
    path: "/book-appointment",
    keywords: [
      "Book dental consultation Hyderabad",
      "Dentist appointment demo",
      "SmileCraft Dental Studio booking",
    ],
  },
  privacyPolicy: {
    title: "Privacy Policy (Clinic Legal Review Draft) | SmileCraft Dental Studio",
    description:
      "Clinic privacy draft covering minimal patient booking fields, separate WhatsApp vs optional follow-up consent withdrawal, QR verification limits, Pay at Clinic handling, and Supabase RLS access controls.",
    path: "/privacy-policy",
  },
  terms: {
    title: "Terms & Conditions (Clinic Legal Review Draft) | SmileCraft Dental Studio",
    description:
      "Clinic service terms draft covering appointment request workflow, QR-verified confirmation slips, Pay at Clinic billing, non-diagnostic AI FAQ boundaries, and portfolio demo notice.",
    path: "/terms",
  },
  confirmation: {
    title: "Check Appointment Status & Confirmation Slip | SmileCraft Dental Studio",
    description:
      "Verify your booking request status, download your A4 appointment confirmation PDF slip after reception approval, or withdraw optional follow-up communication consent.",
    path: "/confirmation",
    noIndex: true,
  },
  checkAppointmentStatus: {
    title: "Check Appointment Status | SmileCraft Dental Studio",
    description:
      "Check your dental appointment request status using your private tracking link or booking reference and registered mobile number.",
    path: "/check-appointment-status",
    noIndex: true,
  },
  demoAdmin: {
    title: "Demo Admin Dashboard | SmileCraft Dental Studio (Internal Demo)",
    description:
      "Internal portfolio demo dashboard using fictional browser-local mock records only.",
    path: "/demo-admin",
    noIndex: true,
  },
} as const;

export function buildPageMetadata(input: PageSeoInput): Metadata {
  const canonicalUrl = `${clinicConfig.seo.siteUrl.replace(/\/$/, "")}${
    input.path
  }`;
  // Keep fictional demo pages noindex until clinicConfig.clinic.isVerifiedClinic is true
  const shouldNoIndex =
    Boolean(input.noIndex) || !clinicConfig.clinic.isVerifiedClinic;

  return {
    title: input.title,
    description: input.description,
    keywords: input.keywords ? [...input.keywords] : undefined,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: input.title,
      description: input.description,
      url: canonicalUrl,
      siteName: clinicConfig.clinic.name,
      locale: "en_IN",
      type: "website",
      images: [
        {
          url: "/images/hero-clinic.jpg",
          width: 1200,
          height: 800,
          alt: "SmileCraft Dental Studio modern interior showcase",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description: input.description,
      images: ["/images/hero-clinic.jpg"],
    },
    robots: shouldNoIndex
      ? {
          index: false,
          follow: false,
          nocache: true,
          googleBot: {
            index: false,
            follow: false,
          },
        }
      : {
          index: true,
          follow: true,
        },
  };
}
