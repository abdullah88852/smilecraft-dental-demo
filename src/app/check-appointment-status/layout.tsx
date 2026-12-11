import type { ReactNode } from "react";
import { buildPageMetadata, SEO_PAGES } from "@/config/seoConfig";

export const metadata = buildPageMetadata(SEO_PAGES.checkAppointmentStatus);

export default function CheckAppointmentStatusLayout({
  children,
}: {
  children: ReactNode;
}) {
  return children;
}
