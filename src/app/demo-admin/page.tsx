import type { Metadata } from "next";
import { DemoAdminShell } from "@/components/admin/DemoAdminShell";
import { buildPageMetadata, SEO_PAGES } from "@/config/seoConfig";

export const metadata: Metadata = buildPageMetadata(SEO_PAGES.demoAdmin);

export default function DemoAdminPage() {
  return <DemoAdminShell />;
}
