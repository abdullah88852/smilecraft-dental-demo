import type { MetadataRoute } from "next";
import { clinicConfig } from "@/config/clinicConfig";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = clinicConfig.seo.siteUrl.replace(/\/$/, "");

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/admin/",
          "/api/",
          "/verify-appointment/",
          "/check-appointment-status",
          "/confirmation",
          "/demo-admin",
          "/demo-admin/",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
