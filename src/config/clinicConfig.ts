/**
 * Central editable configuration for SmileCraft Dental Studio.
 *
 * IMPORTANT PORTFOLIO DEMO NOTICE:
 * All real clinic contact details, verified addresses, Google Maps embeds,
 * WhatsApp numbers, social links, Search Console codes, and JSON-LD activation
 * flags are intentionally left unconfigured (empty) until an authorized clinic
 * owner supplies verified details.
 */

export interface ClinicConfiguration {
  clinic: {
    name: string;
    legalName: string;
    tagline: string;
    city: string;
    region: string;
    country: string;
    /** Set to true ONLY after real clinic details are verified and authorized. */
    isVerifiedClinic: boolean;
  };
  contact: {
    /** Display label when phone is not yet configured */
    phonePlaceholder: string;
    /** E.164 format e.g. "+914012345678" — leave empty until verified */
    phoneE164: string;
    /** Display format e.g. "+91 40 1234 5678" — leave empty until verified */
    phoneDisplay: string;
    /** Digits only without '+' for wa.me link e.g. "919876543210" — leave empty until verified */
    whatsappDigits: string;
    /** Verified email address — leave empty until verified */
    email: string;
    emailPlaceholder: string;
    /** Verified street address — leave empty until verified */
    addressLine1: string;
    addressLine2: string;
    addressPlaceholder: string;
    hours: Array<{ day: string; time: string }>;
  };
  maps: {
    /** Authorized Google Maps Embed URL (from Google Maps Share -> Embed) */
    authorizedEmbedUrl: string;
    /** Authorized Google Maps Directions URL */
    directionsUrl: string;
  };
  social: {
    instagramUrl: string;
    facebookUrl: string;
    linkedinUrl: string;
    youtubeUrl: string;
  };
  seo: {
    /** Production canonical origin e.g. "https://www.yourdomain.example" */
    siteUrl: string;
    /** Google Search Console HTML tag verification token (content value only) */
    googleSiteVerification: string;
    /** Set to true ONLY when real clinic address, phone, and hours are verified */
    enableLocalBusinessJsonLd: boolean;
  };
  analytics: {
    /** Optional GA4 Measurement ID e.g. "G-XXXXXXXXXX" — leave empty until authorized */
    measurementId: string;
  };
}

export const clinicConfig: ClinicConfiguration = {
  clinic: {
    name: "SmileCraft Dental Studio",
    legalName: "SmileCraft Dental Studio (Portfolio Demo)",
    tagline:
      "Calm, design-led dental consultation and preventive care showcase in Hyderabad.",
    city: "Hyderabad",
    region: "Telangana",
    country: "IN",
    isVerifiedClinic: false,
  },
  contact: {
    phonePlaceholder: "Clinic phone pending verification",
    phoneE164: "",
    phoneDisplay: "",
    whatsappDigits: "",
    email: "",
    emailPlaceholder: "Clinic email pending verification",
    addressLine1: "",
    addressLine2: "Hyderabad, Telangana, India",
    addressPlaceholder: "Verified clinic street address pending",
    hours: [
      { day: "Monday – Saturday", time: "Sample Hours: 9:30 AM – 8:00 PM" },
      { day: "Sunday", time: "Sample Hours: By Appointment / Closed" },
    ],
  },
  maps: {
    authorizedEmbedUrl: "",
    directionsUrl: "",
  },
  social: {
    instagramUrl: "",
    facebookUrl: "",
    linkedinUrl: "",
    youtubeUrl: "",
  },
  seo: {
    siteUrl:
      process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
      "https://smilecraft-demo.example",
    googleSiteVerification: "",
    enableLocalBusinessJsonLd: false,
  },
  analytics: {
    measurementId: "",
  },
};

export function isPhoneConfigured(): boolean {
  return clinicConfig.contact.phoneE164.trim().length > 0;
}

export function isEmailConfigured(): boolean {
  return clinicConfig.contact.email.trim().length > 0;
}

export function isAddressConfigured(): boolean {
  return clinicConfig.contact.addressLine1.trim().length > 0;
}

export function isWhatsAppConfigured(): boolean {
  return /^\d{10,15}$/.test(clinicConfig.contact.whatsappDigits.trim());
}

export function isMapEmbedConfigured(): boolean {
  return clinicConfig.maps.authorizedEmbedUrl.trim().startsWith("https://");
}

export function isDirectionsConfigured(): boolean {
  return clinicConfig.maps.directionsUrl.trim().startsWith("https://");
}

export function buildWhatsAppChatUrl(prefillMessage: string): string | null {
  if (!isWhatsAppConfigured()) return null;
  const digits = clinicConfig.contact.whatsappDigits.trim();
  return `https://wa.me/${digits}?text=${encodeURIComponent(prefillMessage)}`;
}
