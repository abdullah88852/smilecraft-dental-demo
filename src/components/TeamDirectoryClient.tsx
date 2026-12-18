"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { CalendarPlus, Clock, Languages } from "lucide-react";
import { DENTISTS } from "@/data/clinicData";
import { BookAppointmentButton } from "./booking/BookAppointmentButton";

export function TeamDirectoryClient() {
  const prefersReduced = useReducedMotion();
  const [isDesktop, setIsDesktop] = useState(true);

  useEffect(() => {
    const check = () => setIsDesktop(window.innerWidth >= 768);
    check();
    window.addEventListener("resize", check, { passive: true });
    return () => window.removeEventListener("resize", check);
  }, []);

  return (
    <section
      aria-labelledby="team-directory-heading"
      className="py-10 sm:py-14 bg-white border-b border-slate-200/80 overflow-x-clip"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <h2 id="team-directory-heading" className="sr-only">
          Dental clinicians
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {DENTISTS.map((dentist, idx) => {
            const initialOffset = prefersReduced
              ? { opacity: 0 }
              : isDesktop
                ? { opacity: 0, x: idx % 2 === 0 ? -30 : 30 }
                : { opacity: 0, y: 24 };

            return (
              <motion.article
                key={dentist.id}
                initial={initialOffset}
                whileInView={{ opacity: 1, x: 0, y: 0 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{
                  duration: prefersReduced ? 0.2 : 0.42,
                  delay: prefersReduced ? 0 : idx * 0.09,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between hover:border-teal-700/60 transition-colors"
              >
                <div>
                  <div className="relative aspect-[4/3] bg-mint-50 overflow-hidden">
                    <Image
                      src={dentist.image}
                      alt={dentist.imageAlt}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover object-top"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-white/95 text-navy-900 text-xs font-medium border border-slate-200">
                      Demo profile
                    </span>
                  </div>

                  <div className="p-4 sm:p-5 space-y-2.5">
                    <div>
                      <h3 className="text-lg font-bold text-navy-900">
                        {dentist.name}
                      </h3>
                      <p className="text-sm font-semibold text-teal-700">
                        {dentist.focusArea}
                      </p>
                      <p className="text-sm text-slate-500 mt-0.5">
                        {dentist.credentialsPlaceholder}
                      </p>
                    </div>

                    <p className="text-base text-slate-600 line-clamp-3">
                      {dentist.bio}
                    </p>

                    <div className="space-y-1 text-sm text-slate-600 pt-1">
                      <p className="flex items-center gap-2">
                        <Languages
                          className="w-4 h-4 text-teal-700 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{dentist.languages.join(", ")}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Clock
                          className="w-4 h-4 text-teal-700 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{dentist.availabilityNote}</span>
                      </p>
                    </div>
                  </div>
                </div>

                <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2.5">
                  <Link
                    href={`/team/${dentist.id}`}
                    className="min-h-[44px] inline-flex items-center justify-center px-3 py-2 rounded-xl border border-slate-200 text-navy-900 text-sm font-semibold hover:bg-mint-50 transition-colors"
                  >
                    Profile
                  </Link>
                  <BookAppointmentButton
                    preferredDentistId={dentist.id}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-navy-900 transition-colors cursor-pointer"
                  >
                    <CalendarPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Book</span>
                  </BookAppointmentButton>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
