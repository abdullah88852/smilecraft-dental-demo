import type { MetadataRoute } from "next";
import { clinicConfig } from "@/config/clinicConfig";
import { DENTISTS, TREATMENTS } from "@/data/clinicData";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = clinicConfig.seo.siteUrl.replace(/\/$/, "");
  const lastModified = new Date("2026-12-09T00:00:00.000Z");

  const staticRoutes: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority: number;
  }> = [
    { path: "/", changeFrequency: "weekly", priority: 1.0 },
    { path: "/about", changeFrequency: "monthly", priority: 0.8 },
    { path: "/team", changeFrequency: "monthly", priority: 0.85 },
    { path: "/treatments", changeFrequency: "weekly", priority: 0.9 },
    { path: "/gallery", changeFrequency: "monthly", priority: 0.75 },
    { path: "/reviews", changeFrequency: "monthly", priority: 0.75 },
    { path: "/book-appointment", changeFrequency: "weekly", priority: 0.9 },
    { path: "/contact", changeFrequency: "monthly", priority: 0.8 },
    { path: "/privacy-policy", changeFrequency: "yearly", priority: 0.3 },
    { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
  ];

  const treatmentRoutes: MetadataRoute.Sitemap = TREATMENTS.map((t) => ({
    url: `${baseUrl}/treatments/${t.id}`,
    lastModified,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  const teamRoutes: MetadataRoute.Sitemap = DENTISTS.map((d) => ({
    url: `${baseUrl}/team/${d.id}`,
    lastModified,
    changeFrequency: "monthly",
    priority: 0.75,
  }));

  return [
    ...staticRoutes.map((route) => ({
      url: `${baseUrl}${route.path}`,
      lastModified,
      changeFrequency: route.changeFrequency,
      priority: route.priority,
    })),
    ...treatmentRoutes,
    ...teamRoutes,
  ];
}
