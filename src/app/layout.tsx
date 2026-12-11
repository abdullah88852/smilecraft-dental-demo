import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Instrument_Serif } from "next/font/google";
import { DemoClinicProvider } from "@/context/DemoClinicContext";
import { clinicConfig } from "@/config/clinicConfig";
import { buildPageMetadata, SEO_PAGES } from "@/config/seoConfig";
import { ClinicJsonLd } from "@/components/seo/ClinicJsonLd";
import { GoogleAnalyticsLoader } from "@/components/seo/GoogleAnalyticsLoader";
import { SiteFloatingWidgets } from "@/components/SiteFloatingWidgets";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  variable: "--font-instrument-serif",
  weight: ["400"],
  style: ["normal", "italic"],
  display: "swap",
});

const baseMetadata = buildPageMetadata(SEO_PAGES.home);

export const metadata: Metadata = {
  ...baseMetadata,
  metadataBase: new URL(clinicConfig.seo.siteUrl),
  ...(clinicConfig.seo.googleSiteVerification
    ? {
        verification: {
          google: clinicConfig.seo.googleSiteVerification,
        },
      }
    : {}),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${instrumentSerif.variable}`}
    >
      <body className="font-sans antialiased bg-white text-navy-900">
        <ClinicJsonLd />
        <GoogleAnalyticsLoader />
        <DemoClinicProvider>
          {children}
          <SiteFloatingWidgets />
        </DemoClinicProvider>
      </body>
    </html>
  );
}
