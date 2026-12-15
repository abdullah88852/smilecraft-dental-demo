import type { Metadata } from "next";
import localFont from "next/font/local";
import { DemoClinicProvider } from "@/context/DemoClinicContext";
import { clinicConfig } from "@/config/clinicConfig";
import { buildPageMetadata, SEO_PAGES } from "@/config/seoConfig";
import { ClinicJsonLd } from "@/components/seo/ClinicJsonLd";
import { GoogleAnalyticsLoader } from "@/components/seo/GoogleAnalyticsLoader";
import { SiteFloatingWidgets } from "@/components/SiteFloatingWidgets";
import "./globals.css";

const plusJakarta = localFont({
  src: [
    {
      path: "../../public/fonts/plus-jakarta-sans-latin-400.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/plus-jakarta-sans-latin-500.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../public/fonts/plus-jakarta-sans-latin-600.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../public/fonts/plus-jakarta-sans-latin-700.woff2",
      weight: "700",
      style: "normal",
    },
    {
      path: "../../public/fonts/plus-jakarta-sans-latin-800.woff2",
      weight: "800",
      style: "normal",
    },
  ],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const instrumentSerif = localFont({
  src: [
    {
      path: "../../public/fonts/instrument-serif-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/instrument-serif-latin-400-italic.woff2",
      weight: "400",
      style: "italic",
    },
  ],
  variable: "--font-instrument-serif",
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
