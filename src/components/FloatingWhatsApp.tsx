"use client";

import { motion } from "framer-motion";
import { MessageCircle } from "lucide-react";
import {
  buildWhatsAppChatUrl,
  isWhatsAppConfigured,
} from "@/config/clinicConfig";

/**
 * Floating WhatsApp click-to-chat button.
 * Remains hidden until a verified clinic WhatsApp number is supplied in clinicConfig.ts.
 */
export function FloatingWhatsApp() {
  if (!isWhatsAppConfigured()) {
    return null;
  }

  const whatsappUrl = buildWhatsAppChatUrl(
    "Hello SmileCraft Dental Studio, I would like to inquire about scheduling a dental consultation."
  );

  if (!whatsappUrl) return null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.85, y: 16 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ delay: 0.6, duration: 0.35 }}
      className="fixed bottom-5 right-5 z-40"
    >
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Open WhatsApp chat with SmileCraft Dental Studio"
        className="group relative inline-flex items-center gap-2.5 pl-3.5 pr-4 py-3 rounded-full bg-[#128C7E] text-white shadow-[0_14px_30px_-8px_rgba(18,140,126,0.6)] hover:bg-[#075E54] hover:-translate-y-0.5 transition-all duration-200"
      >
        <span className="relative flex h-3 w-3" aria-hidden="true">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-200 opacity-75" />
          <span className="relative inline-flex rounded-full h-3 w-3 bg-teal-300" />
        </span>
        <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span className="text-xs sm:text-sm font-bold tracking-wide">
          WhatsApp
        </span>
      </a>
    </motion.div>
  );
}
