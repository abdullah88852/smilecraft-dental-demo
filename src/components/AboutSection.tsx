"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, Sparkles, Compass } from "lucide-react";

const STUDIO_PILLARS = [
  {
    title: "Calm, Acoustic-Mindful Suites",
    detail:
      "Bright natural light, warm timber accents, and a welcoming layout crafted to ease dental anxiety.",
  },
  {
    title: "Step-by-Step Visual Walkthroughs",
    detail:
      "Every consultation begins with listening first, followed by clear chairside explanations in plain language.",
  },
  {
    title: "Sterilization & Hygiene Focus",
    detail:
      "Structured instrument sterilization workflows and clean operatory preparation between every visit.",
  },
];

export function AboutSection() {
  const prefersReduced = useReducedMotion();
  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="pt-8 pb-12 sm:py-16 lg:py-24 bg-white overflow-x-clip"
    >
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-10 lg:gap-14 items-center">
          {/* Studio Photography */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 relative"
          >
            <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden border border-slate-200/80 shadow-[0_20px_50px_-20px_rgba(11,31,58,0.2)] aspect-[16/10] sm:aspect-[4/3] group">
              <Image
                src="/images/about-studio.jpg"
                alt="Modern sunlit dental treatment operatory with white and navy ergonomic dental chair and teal ambient lighting"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover group-hover:scale-105 transition-transform duration-700"
              />
            </div>

            {/* Connected Studio Philosophy Card */}
            <div className="mt-2.5 sm:mt-0 sm:absolute sm:-bottom-6 sm:left-6 sm:right-6 md:right-auto md:w-80 rounded-2xl bg-navy-900 text-white p-4 sm:p-5 shadow-xl border border-white/10">
              <div className="flex items-center gap-2 text-teal-300 text-[11px] sm:text-xs font-bold uppercase tracking-wider mb-1">
                <Compass className="w-4 h-4" aria-hidden="true" />
                <span>Hyderabad Studio Philosophy</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                Designed to feel less like a clinical waiting room and more like
                a calm, attentive neighborhood health studio.
              </p>
            </div>
          </motion.div>

          {/* Editorial Content */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.45, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 space-y-4 sm:space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 border border-teal-200/80 text-teal-700 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>About the Clinic</span>
            </div>

            <h2
              id="about-heading"
              className="text-2xl sm:text-4xl font-extrabold tracking-tight text-navy-900 leading-tight"
            >
              Precision Dentistry Meets{" "}
              <span className="font-serif italic font-normal text-teal-600">
                Human Warmth
              </span>
              .
            </h2>

            <p className="text-slate-600 text-sm sm:text-lg leading-relaxed">
              Designed for families, working professionals, and students in
              Hyderabad, SmileCraft Dental Studio is a portfolio concept pairing
              contemporary dental workflows with clear, unhurried communication.
            </p>

            <div className="space-y-2.5 sm:space-y-3.5 pt-1">
              {STUDIO_PILLARS.map((pillar) => (
                <div
                  key={pillar.title}
                  className="flex items-start gap-3 p-3.5 sm:p-4 rounded-2xl bg-slate-50/90 border border-slate-200/70 hover:border-teal-500/40 transition-colors"
                >
                  <CheckCircle2
                    className="w-4 h-4 sm:w-5 sm:h-5 text-teal-600 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-navy-900">
                      {pillar.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                      {pillar.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
