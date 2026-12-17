import { ShieldPlus, FileCheck2, HeartHandshake } from "lucide-react";

const SHORT_REASONS = [
  {
    title: "Visible sterilization workflows",
    description:
      "Sealed instrument pouches and dedicated operatory cleaning between every appointment.",
    icon: ShieldPlus,
  },
  {
    title: "Written fee ranges first",
    description:
      "Transparent options and expected costs shared before starting any treatment.",
    icon: FileCheck2,
  },
  {
    title: "Calm, unhurried visits",
    description:
      "Plain-language explanations in English, Telugu, or Hindi at a pace suited to you.",
    icon: HeartHandshake,
  },
];

export function WhyChooseUsSection() {
  return (
    <section
      id="why-us"
      aria-labelledby="why-us-heading"
      className="py-10 sm:py-14 bg-white border-b border-slate-200/80"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="space-y-1.5">
          <h2
            id="why-us-heading"
            className="text-2xl sm:text-3xl font-bold text-navy-900"
          >
            Why choose us
          </h2>
          <p className="text-base text-slate-600">
            Three straightforward commitments behind every consultation.
          </p>
        </div>

        {/* Simple clean icon list, not large boxes */}
        <ul className="divide-y divide-slate-200 border-y border-slate-200">
          {SHORT_REASONS.map((item) => {
            const Icon = item.icon;
            return (
              <li
                key={item.title}
                className="py-4 sm:py-5 flex items-start gap-4"
              >
                <div className="w-11 h-11 rounded-xl bg-mint-100 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 text-teal-700" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-semibold text-navy-900">
                    {item.title}
                  </h3>
                  <p className="text-base text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
