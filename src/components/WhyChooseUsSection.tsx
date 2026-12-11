"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  ShieldPlus,
  FileCheck2,
  ScanLine,
  Clock,
  HeartHandshake,
  Languages,
  ArrowRight,
} from "lucide-react";
import { WHY_CHOOSE_US, type WhyChooseUsItem } from "@/data/clinicData";
import { BookAppointmentButton } from "./booking/BookAppointmentButton";

function FeatureIcon({ name }: { name: WhyChooseUsItem["iconName"] }) {
  const cls = "w-5 h-5 text-teal-300";
  switch (name) {
    case "ShieldPlus":
      return <ShieldPlus className={cls} aria-hidden="true" />;
    case "FileCheck2":
      return <FileCheck2 className={cls} aria-hidden="true" />;
    case "ScanLine":
      return <ScanLine className={cls} aria-hidden="true" />;
    case "Clock":
      return <Clock className={cls} aria-hidden="true" />;
    case "HeartHandshake":
      return <HeartHandshake className={cls} aria-hidden="true" />;
    case "Languages":
      return <Languages className={cls} aria-hidden="true" />;
  }
}

export function WhyChooseUsSection() {
  const prefersReduced = useReducedMotion();
  return (
    <section
      id="why-us"
      aria-labelledby="why-us-heading"
      className="relative overflow-hidden py-12 sm:py-16 lg:py-24 bg-navy-900 text-white"
    >
      {/* Ambient teal radial glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 right-0 w-[30rem] h-[30rem] rounded-full bg-teal-500/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -left-16 w-[28rem] h-[28rem] rounded-full bg-teal-400/10 blur-3xl"
      />

      <div className="relative max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 sm:gap-6 mb-8 sm:mb-12">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.08 }}
            transition={{ duration: 0.4 }}
            className="max-w-2xl space-y-2.5 sm:space-y-3"
          >
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-teal-400/30 text-teal-300 text-xs font-bold uppercase tracking-wider">
              Why Choose SmileCraft
            </span>
            <h2
              id="why-us-heading"
              className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white"
            >
              Built Around{" "}
              <span className="font-serif italic font-normal text-teal-300">
                Clarity, Hygiene &amp; Comfort
              </span>
            </h2>
            <p className="text-slate-300 text-sm sm:text-lg leading-relaxed">
              Every touchpoint in our Hyderabad studio concept is structured to
              remove guesswork—from transparent estimates to calm, unhurried
              chairside conversations.
            </p>
          </motion.div>

          <BookAppointmentButton
            className="inline-flex items-center gap-2 self-start lg:self-auto px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl bg-teal-500 text-navy-950 font-bold text-xs sm:text-sm hover:bg-teal-400 transition-colors shrink-0 cursor-pointer"
          >
            <span>Book Appointment</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </BookAppointmentButton>
        </div>

        {/* Mobile 2 cols, Tablet 3 cols, Desktop 4 cols — paired alternating left/right entrances */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4 lg:gap-5">
          {WHY_CHOOSE_US.map((item, idx) => {
            const slideX = prefersReduced ? 0 : idx % 2 === 0 ? -20 : 20;
            return (
              <motion.div
                key={item.id}
                initial={prefersReduced ? false : { opacity: 0, x: slideX, y: 10 }}
                whileInView={{ opacity: 1, x: 0, y: 0 }}
                viewport={{ once: true, amount: 0.08 }}
                transition={{
                  duration: 0.4,
                  delay: Math.min((idx % 4) * 0.05, 0.2),
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="rounded-2xl sm:rounded-3xl bg-white/[0.05] border border-white/10 p-3.5 sm:p-5 hover:bg-white/[0.09] hover:border-teal-400/50 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-start"
              >
                <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-teal-500/15 border border-teal-400/25 flex items-center justify-center mb-3 sm:mb-4 shrink-0">
                  <FeatureIcon name={item.iconName} />
                </div>
                <h3 className="text-sm sm:text-base font-bold text-white leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 mt-1.5 sm:mt-2 leading-relaxed">
                  {item.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
