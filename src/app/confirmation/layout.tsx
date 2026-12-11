import type { ReactNode } from "react";
import { buildPageMetadata, SEO_PAGES } from "@/config/seoConfig";

export const metadata = buildPageMetadata(SEO_PAGES.confirmation);

export default function ConfirmationLayout({ children }: { children: ReactNode }) {
  return children;
}
