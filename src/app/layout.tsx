import type { Metadata } from "next";
import localFont from "next/font/local";
import { DemoClinicProvider } from "@/context/DemoClinicContext";
import { clinicConfig } from "@/config/clinicConfig";
import { buildPageMetadata, SEO_PAGES } from "@/config/seoConfig";
import { ClinicJsonLd } from "@/components/seo/ClinicJsonLd";
import { GoogleAnalyticsLoader } from "@/components/seo/GoogleAnalyticsLoader";
import { SiteFloatingWidgets } from "@/components/SiteFloatingWidgets";
import "./globals.css";

const figtree = localFont({
  src: [
    {
      path: "../../public/fonts/figtree-latin-400.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/figtree-latin-500.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../public/fonts/figtree-latin-600.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../public/fonts/figtree-latin-700.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-figtree",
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
      className={figtree.variable}
    >
      <body className="font-sans text-base antialiased bg-white text-navy-900">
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
