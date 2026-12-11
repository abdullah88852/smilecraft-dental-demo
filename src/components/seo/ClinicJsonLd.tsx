import { clinicConfig } from "@/config/clinicConfig";

/**
 * Optional Schema.org Dentist / LocalBusiness JSON-LD component.
 * Renders NOTHING while clinicConfig.clinic.isVerifiedClinic or
 * clinicConfig.seo.enableLocalBusinessJsonLd is false, preventing any
 * unverified or fictional local business structured data from being published.
 */
export function ClinicJsonLd() {
  if (
    !clinicConfig.clinic.isVerifiedClinic ||
    !clinicConfig.seo.enableLocalBusinessJsonLd ||
    !clinicConfig.contact.addressLine1 ||
    !clinicConfig.contact.phoneE164
  ) {
    return null;
  }

  const schema = {
    "@context": "https://schema.org",
    "@type": "Dentist",
    name: clinicConfig.clinic.name,
    url: clinicConfig.seo.siteUrl,
    telephone: clinicConfig.contact.phoneE164,
    ...(clinicConfig.contact.email ? { email: clinicConfig.contact.email } : {}),
    address: {
      "@type": "PostalAddress",
      streetAddress: clinicConfig.contact.addressLine1,
      addressLocality: clinicConfig.clinic.city,
      addressRegion: clinicConfig.clinic.region,
      addressCountry: clinicConfig.clinic.country,
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
