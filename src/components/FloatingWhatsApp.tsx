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
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4, duration: 0.25 }}
      className="fixed bottom-4 left-4 sm:bottom-5 sm:left-5 z-30"
    >
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Open WhatsApp chat with SmileCraft Dental Studio"
        className="group relative inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-[#128C7E] text-white shadow-md hover:bg-[#075E54] transition-colors duration-200"
      >
        <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span className="text-xs font-semibold tracking-wide">
          WhatsApp
        </span>
      </a>
    </motion.div>
  );
}
