# SmileCraft Dental Studio — SEO, Search Console & Launch Readiness Guide

This document explains how to prepare the website for production search indexing, Google Search Console verification, Google Analytics, and verified clinic details.

> **Important:** All real-world business details in `src/config/clinicConfig.ts` are intentionally left unconfigured (`""` / `false`) in this portfolio demo so no unverified phone numbers, addresses, credentials, or structured data are published.

---

## 1. Central Configuration File
Edit **`src/config/clinicConfig.ts`** when onboarding a real clinic:

1. **`clinic.isVerifiedClinic`**: Set to `true` only after all clinic details are verified and approved by the clinic owner. While `false`, all pages automatically emit `noindex, nofollow` metadata so fictional demo content is not indexed prematurely.
2. **`contact`**:
   - `phoneE164`: Verified E.164 phone number (e.g., `+9140XXXXXXXX`). Enables all **Call Now** buttons site-wide.
   - `phoneDisplay`: Human-readable display format.
   - `whatsappDigits`: Verified WhatsApp Business number (digits only, e.g., `9198XXXXXXXX`). Enables the Contact WhatsApp button and the floating WhatsApp click-to-chat widget.
   - `email`: Verified clinic inquiry email address.
   - `addressLine1` / `addressLine2`: Verified clinic street address in Hyderabad.
   - `hours`: Verified weekly clinic opening hours.
3. **`maps`**:
   - `authorizedEmbedUrl`: Official Google Maps embed `src` (`https://www.google.com/maps/embed?pb=...`) copied from Google Maps -> Share -> Embed a map. Replaces the neutral map placeholder with a lazy-loaded `<iframe>`.
   - `directionsUrl`: Official Google Maps Place / Directions URL (`https://www.google.com/maps/...`). Enables **Get Directions** buttons.
4. **`social`**: Add verified HTTPS URLs for Instagram, Facebook, LinkedIn, and YouTube.
5. **`seo.siteUrl`**: Set your production canonical domain (e.g., `https://www.yourclinicdomain.in`). This drives canonical URLs, Open Graph URLs, `robots.txt`, and `sitemap.xml`.
6. **`seo.enableLocalBusinessJsonLd`**: Set to `true` only when `isVerifiedClinic`, `addressLine1`, and `phoneE164` are verified. This activates the Schema.org `Dentist` JSON-LD script in `src/components/seo/ClinicJsonLd.tsx`.

---

## 2. Google Search Console Setup

1. Open [Google Search Console](https://search.google.com/search-console) and add a **URL prefix** or **Domain** property for your live `siteUrl`.
2. Choose **HTML tag** verification and copy the `content` token (the string inside `content="..."`, not the whole meta tag).
3. Paste that token into `clinicConfig.seo.googleSiteVerification` in `src/config/clinicConfig.ts`.
4. Deploy the site (`npm run build`), then click **Verify** in Google Search Console.

---

## 3. XML Sitemap & `robots.txt` Verification

- **`/sitemap.xml`** (`src/app/sitemap.ts`):
  - Includes `/`, `/about`, `/dentists`, `/treatments`, all 8 `/treatments/[slug]` pages, `/book-appointment`, `/contact`, `/privacy-policy`, and `/terms`.
  - Automatically excludes `/demo-admin`.
  - After verifying in Search Console, open **Sitemaps** -> submit `sitemap.xml`.
- **`/robots.txt`** (`src/app/robots.ts`):
  - Allows crawling of public routes (`/`).
  - Explicitly disallows `/demo-admin` and `/demo-admin/`.
  - References `${siteUrl}/sitemap.xml`.

---

## 4. Optional Google Analytics (GA4) Setup

1. Create a GA4 property and copy its **Measurement ID** (`G-XXXXXXXXXX`).
2. Paste it into `clinicConfig.analytics.measurementId` in `src/config/clinicConfig.ts`.
3. `src/components/seo/GoogleAnalyticsLoader.tsx` will load `gtag.js` via `next/script` (`afterInteractive`). When `measurementId` is empty, zero analytics scripts are loaded.

---

## 5. Pre-Launch Clinic Checklist

Before publishing for a real clinic:
- [ ] Replace placeholder dentist names, photos, bios, and `[Verified qualification placeholder]` strings in `src/data/clinicData.ts` and `src/data/bookingMockData.ts` with verified Dental Council registration details.
- [ ] Replace demo `/privacy-policy` and `/terms` copy with the clinic's approved legal policies.
- [ ] Connect `/book-appointment` and `ContactForm.tsx` to a real backend database/API and email/SMS provider, and remove or protect `/demo-admin` behind real authentication.
