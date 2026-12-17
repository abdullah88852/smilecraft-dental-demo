"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, ScanLine, Clock } from "lucide-react";
import { getIstClinicOpenStatus, type ClinicIstOpenStatus } from "@/lib/timezone/ist";

export function TrustStripSection() {
  const [status, setStatus] = useState<ClinicIstOpenStatus | null>(null);

  useEffect(() => {
    setStatus(getIstClinicOpenStatus(new Date()));
  }, []);

  return (
    <section
      aria-label="Clinic trust highlights"
      className="bg-white border-b border-slate-200/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6">
          {/* Row 1: Hygiene */}
          <div className="flex items-center gap-3 min-h-[44px]">
            <div className="w-10 h-10 rounded-xl bg-mint-100 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-teal-700" aria-hidden="true" />
            </div>
            <div className="text-base text-navy-900 leading-snug">
              <span className="font-semibold">Hygiene &amp; sterilization</span>
              <span className="block text-sm text-slate-600">
                Sealed instruments between visits
              </span>
            </div>
          </div>

          {/* Row 2: Clear explanations */}
          <div className="flex items-center gap-3 min-h-[44px]">
            <div className="w-10 h-10 rounded-xl bg-mint-100 flex items-center justify-center shrink-0">
              <ScanLine className="w-5 h-5 text-teal-700" aria-hidden="true" />
            </div>
            <div className="text-base text-navy-900 leading-snug">
              <span className="font-semibold">Clear explanations</span>
              <span className="block text-sm text-slate-600">
                Written options before treatment
              </span>
            </div>
          </div>

          {/* Row 3: Timings + Open Now / Closed indicator in India time */}
          <div className="flex items-center gap-3 min-h-[44px]">
            <div className="w-10 h-10 rounded-xl bg-mint-100 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5 text-teal-700" aria-hidden="true" />
            </div>
            <div className="text-base text-navy-900 leading-snug min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">Mon–Sat · 9:30 AM–8 PM</span>
                {status && (
                  <span
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold ${
                      status.isOpen
                        ? "bg-mint-100 text-teal-800 border border-teal-200"
                        : "bg-slate-100 text-slate-700 border border-slate-200"
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        status.isOpen ? "bg-teal-700" : "bg-marigold-400"
                      }`}
                      aria-hidden="true"
                    />
                    {status.statusLabel}
                  </span>
                )}
              </div>
              <span className="block text-sm text-slate-600">
                Sample clinic hours (IST)
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
