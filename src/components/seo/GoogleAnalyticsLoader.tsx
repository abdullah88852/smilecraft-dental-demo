import Script from "next/script";
import { clinicConfig } from "@/config/clinicConfig";

/**
 * Optional Google Analytics 4 loader.
 * Remains completely inactive until a real Measurement ID is provided in clinicConfig.ts.
 */
export function GoogleAnalyticsLoader() {
  const id = clinicConfig.analytics.measurementId.trim();
  if (!id || !/^G-[A-Z0-9]+$/i.test(id)) {
    return null;
  }

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${id}`}
        strategy="afterInteractive"
      />
      <Script id="google-analytics-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${id}');
        `}
      </Script>
    </>
  );
}
