import type { ReactNode } from "react";
import { PageTransitionWrapper } from "@/components/motion/PageTransitionWrapper";

export default function RootTemplate({ children }: { children: ReactNode }) {
  return <PageTransitionWrapper>{children}</PageTransitionWrapper>;
}
