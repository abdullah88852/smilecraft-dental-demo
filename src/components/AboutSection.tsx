import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";

const ABOUT_POINTS = [
  "Clear chairside visual walkthroughs",
  "Written fee ranges before any procedure",
  "Clean, calm suites built around your comfort",
];

export function AboutSection() {
  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="py-10 sm:py-14 bg-white border-b border-slate-200/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-12 items-center">
          {/* One studio photo */}
          <div className="lg:col-span-6">
            <div className="relative aspect-[16/10] sm:aspect-[4/3] rounded-2xl overflow-hidden border border-slate-200 bg-mint-50">
              <Image
                src="/images/about-studio.jpg"
                alt="Sunlit SmileCraft dental treatment room with white and navy ergonomic dental chair"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </div>

          {/* Two short sentences, three points, link to About page */}
          <div className="lg:col-span-6 space-y-4">
            <h2
              id="about-heading"
              className="text-2xl sm:text-3xl font-bold text-navy-900"
            >
              Calm care designed around people
            </h2>

            <p className="text-base text-slate-600 leading-relaxed">
              SmileCraft Dental Studio is crafted for families, students, and
              working professionals across Hyderabad. Every visit starts with a
              relaxed conversation so you understand your options clearly.
            </p>

            <ul className="space-y-2.5 pt-1">
              {ABOUT_POINTS.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-2.5 text-base text-navy-900"
                >
                  <CheckCircle2
                    className="w-5 h-5 text-teal-700 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            <div className="pt-2">
              <Link
                href="/about"
                className="inline-flex items-center gap-2 min-h-[44px] text-base font-semibold text-teal-700 hover:text-navy-900 transition-colors"
              >
                <span>About our studio</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
