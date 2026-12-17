import { clinicConfig } from "@/config/clinicConfig";

export type TreatmentCategory =
  | "All"
  | "Preventive"
  | "Restorative"
  | "Cosmetic & Alignment"
  | "Pediatric";

export interface TreatmentFaq {
  question: string;
  answer: string;
}

export interface Treatment {
  id: string;
  name: string;
  category: Exclude<TreatmentCategory, "All">;
  shortDescription: string;
  overview: string;
  educationalSummary: string;
  typicalDuration: string;
  samplePriceRange: string;
  image: string;
  imageAlt: string;
  visitSteps: string[];
  faqs: TreatmentFaq[];
  seoTitle: string;
  seoDescription: string;
  iconName:
    | "Stethoscope"
    | "Sparkles"
    | "ShieldCheck"
    | "SlidersHorizontal"
    | "Layers"
    | "Smile"
    | "Sun"
    | "Baby"
    | "Crown"
    | "ScanFace";
}

export interface DentistProfile {
  id: string;
  name: string;
  placeholderTag: string;
  focusArea: string;
  credentialsPlaceholder: string;
  experiencePlaceholder: string;
  languages: string[];
  bio: string;
  extendedBio: string;
  image: string;
  imageAlt: string;
  availabilityNote: string;
  consultationHoursDemo: string;
  clinicalFocusTopics: string[];
  associatedTreatmentIds: string[];
}

export interface WhyChooseUsItem {
  id: string;
  title: string;
  description: string;
  iconName:
    | "ShieldPlus"
    | "FileCheck2"
    | "ScanLine"
    | "Clock"
    | "HeartHandshake"
    | "Languages";
}

export type FaqCategory =
  | "Appointments"
  | "Dental Treatments"
  | "General Dental Care"
  | "Clinic Information"
  | "Patient Experience";

export interface FaqItem {
  id: string;
  category: FaqCategory;
  question: string;
  answer: string;
}

export type GalleryCategory =
  | "All"
  | "Clinic Interior"
  | "Dental Equipment"
  | "Dental Team"
  | "Dental Care"
  | "Smile Gallery";

export interface GalleryItem {
  id: string;
  title: string;
  category: Exclude<GalleryCategory, "All">;
  caption: string;
  image: string;
  alt: string;
}

export interface SampleReview {
  id: string;
  reviewerName: string;
  treatmentLabel: string;
  rating: number;
  visitTypeDemo: string;
  quote: string;
}

export const CLINIC_INFO = {
  name: clinicConfig.clinic.name,
  tagline: "Calm, Precision-Led Dental Care Showcase in Hyderabad",
  city: "Hyderabad, India",
  neighborhood: "Hyderabad",
  addressLine1:
    clinicConfig.contact.addressLine1 || clinicConfig.contact.addressPlaceholder,
  addressLine2: clinicConfig.contact.addressLine2,
  phoneDisplay:
    clinicConfig.contact.phoneDisplay || clinicConfig.contact.phonePlaceholder,
  phoneHref: clinicConfig.contact.phoneE164
    ? `tel:${clinicConfig.contact.phoneE164}`
    : "",
  whatsappDigits: clinicConfig.contact.whatsappDigits,
  email: clinicConfig.contact.email || clinicConfig.contact.emailPlaceholder,
  hours: clinicConfig.contact.hours,
  demoNotice:
    "Portfolio Frontend Showcase — Fictional clinic hours, sample practitioner profiles, and local browser demo data only. No real patient data is transmitted or stored.",
};

export const TREATMENTS: Treatment[] = [
  {
    id: "general-dentistry",
    name: "General Dentistry",
    category: "Preventive",
    shortDescription:
      "Comprehensive oral examinations, dental consultation check-ups, and everyday restorative guidance.",
    overview:
      "Routine dental consultation evaluations designed to review tooth health, gum condition, and bite alignment in a calm, unhurried studio setting in Hyderabad.",
    educationalSummary:
      "General dentistry forms the foundation of long-term oral wellness. During an introductory check-up, a clinician typically reviews medical and dental history, checks enamel and gum surfaces, evaluates existing restorations, and discusses preventive daily habits tailored to everyday comfort.",
    typicalDuration: "30–45 mins (Est. Demo)",
    samplePriceRange: "Sample range: ₹500 – ₹900 (Demo)",
    image: "/images/gallery-consult-lounge.jpg",
    imageAlt:
      "Demo consultation lounge where a clinician discusses a digital dental scan on a tablet with an adult patient",
    visitSteps: [
      "Listening to your priorities and reviewing your dental history",
      "Visual oral examination and digital imaging walkthrough if indicated",
      "Written summary of preventive care and clear fee range estimates",
    ],
    faqs: [
      {
        question: "How often is a routine dental check-up generally discussed?",
        answer:
          "Many dental professionals suggest periodic check-ups every six months or at intervals suited to individual gum and enamel needs. Exact timing is always guided by an in-person clinician.",
      },
      {
        question: "Are radiographs taken at every consultation?",
        answer:
          "Digital X-rays are typically recommended only when visual examination alone cannot assess root structure, bone support, or between-tooth surfaces.",
      },
    ],
    seoTitle:
      "General Dentistry & Dental Consultation | SmileCraft Dental Studio Hyderabad",
    seoDescription:
      "Learn what to expect during a general dentistry check-up and dental consultation at SmileCraft Dental Studio (Hyderabad portfolio showcase).",
    iconName: "Stethoscope",
  },
  {
    id: "teeth-cleaning",
    name: "Teeth Cleaning",
    category: "Preventive",
    shortDescription:
      "Gentle ultrasonic scaling and surface polishing to support everyday gum hygiene and comfort.",
    overview:
      "Scheduled teeth cleaning visits focused on removing plaque and tartar buildup while keeping gum and tooth sensitivity in mind.",
    educationalSummary:
      "Professional scaling and polishing helps clean areas along the gumline and between teeth where routine brushing may leave calcified deposits. Following surface smoothing, clinicians often share gentle brushing and flossing techniques tailored to sensitive gums.",
    typicalDuration: "35–45 mins (Est. Demo)",
    samplePriceRange: "Sample range: ₹1,200 – ₹2,000 (Demo)",
    image: "/images/treatment-cleaning.jpg",
    imageAlt:
      "Ultrasonic dental scaler and polished mirror neatly arranged in a sunlit preventive hygiene suite (licensed demo illustration)",
    visitSteps: [
      "Gentle gum check and sensitivity comfort screening",
      "Ultrasonic scaling and warm-water interdental rinsing",
      "Polishing and personalized everyday oral hygiene tips",
    ],
    faqs: [
      {
        question: "Can teeth cleaning be adapted for sensitive gums?",
        answer:
          "Yes. Clinicians commonly adjust ultrasonic power settings and check comfort throughout the visit so cleaning stays calm and manageable.",
      },
      {
        question: "Does polishing remove natural enamel?",
        answer:
          "Routine polishing uses mild pastes meant to clear surface coffee or tea staining without abrading healthy enamel structure.",
      },
    ],
    seoTitle:
      "Teeth Cleaning & Preventive Scaling | SmileCraft Dental Studio Hyderabad",
    seoDescription:
      "Overview of routine teeth cleaning, ultrasonic scaling, and polishing visits at SmileCraft Dental Studio (Hyderabad portfolio showcase).",
    iconName: "Sparkles",
  },
  {
    id: "root-canal",
    name: "Root Canal Treatment",
    category: "Restorative",
    shortDescription:
      "Structured endodontic consultations focused on comfort, digital imaging, and preserving natural teeth.",
    overview:
      "Step-by-step root canal consultation and canal cleaning workflows planned with local comfort measures and clear post-visit guidance.",
    educationalSummary:
      "Endodontic therapy focuses on cleaning and sealing the inner pulp space of a tooth when deep decay or injury affects inner tissue. Preserving a natural tooth root supports normal biting function alongside an appropriate protective restoration afterward.",
    typicalDuration: "60–90 mins (Est. Demo)",
    samplePriceRange: "Sample range: ₹4,000 – ₹7,500 (Demo)",
    image: "/images/treatment-root-canal.jpg",
    imageAlt:
      "Modern dental operatory equipped with precision microscope and molar wireframe screen (licensed demo scene)",
    visitSteps: [
      "Digital X-ray assessment and local numbing comfort check",
      "Magnified canal cleaning, shaping, and disinfecting rinse",
      "Protective sealing and protective crown consultation if advised",
    ],
    faqs: [
      {
        question: "Why is a consultation needed before root canal treatment?",
        answer:
          "Clinical examination and digital imaging help determine root canal anatomy, inflammation status, and whether tooth structure can support long-term restoration.",
      },
      {
        question: "Does every root-canal treated tooth need a crown?",
        answer:
          "Back molar teeth often benefit from full-coverage protection because they absorb heavier chewing forces, which your dentist evaluates case by case.",
      },
    ],
    seoTitle:
      "Root Canal Consultation & Endodontics | SmileCraft Dental Studio Hyderabad",
    seoDescription:
      "Explore the step-by-step root canal consultation and endodontic walkthrough at SmileCraft Dental Studio (Hyderabad portfolio showcase).",
    iconName: "ShieldCheck",
  },
  {
    id: "braces",
    name: "Braces",
    category: "Cosmetic & Alignment",
    shortDescription:
      "Orthodontic bracket alignment plans including ceramic and metal consultations for teens and adults.",
    overview:
      "Personalized fixed orthodontic consultations tailored to teens and adults, with predictable adjustment milestones.",
    educationalSummary:
      "Orthodontic braces use gentle, controlled forces via ceramic or metallic brackets and wires to gradually guide tooth alignment and bite balance. Consultations review crowding, spacing, jaw harmony, and maintenance routines.",
    typicalDuration: "45 mins consult (Est. Demo)",
    samplePriceRange: "Sample consult: ₹500 (Demo plan varies)",
    image: "/images/treatment-braces.jpg",
    imageAlt:
      "Ceramic orthodontic bracket model with archwire on a clean studio plinth (demo dental display)",
    visitSteps: [
      "Digital bite scan, photographs, and alignment evaluation",
      "Comparison of ceramic and stainless bracket options",
      "Review of estimated timeline and periodic adjustment visits",
    ],
    faqs: [
      {
        question: "Are ceramic brackets very different from metal braces?",
        answer:
          "Ceramic brackets blend closely with natural tooth color for a more discreet appearance, while both systems work along similar orthodontic mechanics.",
      },
      {
        question: "What age groups can consider braces consultations?",
        answer:
          "Orthodontic assessments are common both for growing teens and adults seeking healthier alignment and bite comfort.",
      },
    ],
    seoTitle:
      "Braces & Orthodontic Consultations | SmileCraft Dental Studio Hyderabad",
    seoDescription:
      "Explore orthodontic braces consultation steps for ceramic and metal options at SmileCraft Dental Studio (Hyderabad portfolio showcase).",
    iconName: "SlidersHorizontal",
  },
  {
    id: "clear-aligners",
    name: "Clear Aligners",
    category: "Cosmetic & Alignment",
    shortDescription:
      "Removable, transparent orthodontic tray consultations designed around discreet everyday wear.",
    overview:
      "Digital-scan clear aligner planning allowing adults and older teens to review removable alignment pathways.",
    educationalSummary:
      "Clear aligners are custom-formed transparent trays worn sequentially over daily hours to guide mild-to-moderate orthodontic tooth movements. Being removable during meals and brushing makes daily hygiene straightforward when trays are worn consistently as directed.",
    typicalDuration: "45 mins consult (Est. Demo)",
    samplePriceRange: "Sample scan consult: ₹500 – ₹1,500 (Demo)",
    image: "/images/treatment-aligners.jpg",
    imageAlt:
      "Pair of crystal-clear removable orthodontic aligner trays beside a compact studio storage case (demo illustration)",
    visitSteps: [
      "3D intraoral scan and bite suitability evaluation",
      "Review of staged tray wear routines and digital movement preview",
      "Written aligner plan comparison, retention overview, and fee estimate",
    ],
    faqs: [
      {
        question: "How many hours per day are aligner trays typically worn?",
        answer:
          "Clear aligner systems generally rely on consistent wear (commonly 20–22 hours daily, removed only for meals and brushing) for predictable progress.",
      },
      {
        question: "Are clear aligners suitable for every orthodontic case?",
        answer:
          "Suitability varies with bite complexity. An orthodontist determines after clinical scanning whether clear aligners or braces fit better.",
      },
    ],
    seoTitle:
      "Clear Aligners Consultation | SmileCraft Dental Studio Hyderabad",
    seoDescription:
      "Understand 3D-planned clear aligner consultations and removable orthodontic care at SmileCraft Dental Studio (Hyderabad portfolio showcase).",
    iconName: "ScanFace",
  },
  {
    id: "dental-implants",
    name: "Dental Implants",
    category: "Restorative",
    shortDescription:
      "Planned tooth replacement consultations with 3D imaging review and staged prosthetic restoration.",
    overview:
      "Detailed restorative planning to evaluate bone support, titanium fixture options, and natural-shade crown matching.",
    educationalSummary:
      "A dental implant functions as a biocompatible root support placed into healed jawbone to anchor an artificial tooth crown, bridge, or denture. Careful diagnostic imaging ensures safe anatomy review and realistic healing timelines.",
    typicalDuration: "45–60 mins consult (Est. Demo)",
    samplePriceRange: "Sample implant guide: ₹25,000 – ₹45,000 (Demo)",
    image: "/images/treatment-implants.jpg",
    imageAlt:
      "Cutaway display model of a titanium dental implant fixture, abutment, and porcelain crown (demo display)",
    visitSteps: [
      "3D CBCT imaging review and bone volume assessment",
      "Staged placement and healing timeline walkthrough",
      "Custom shade-matched porcelain crown restoration plan",
    ],
    faqs: [
      {
        question: "Why are implants discussed in stages rather than a single day?",
        answer:
          "Bone integration around the implant fixture takes time before placing the final biting crown. Timelines depend on individual healing and diagnostic findings.",
      },
      {
        question: "Can more than one tooth be supported by implants?",
        answer:
          "Yes, restorative dentists assess single-tooth replacements, multi-tooth bridges, or full-arch solutions depending on bone and bite anatomy.",
      },
    ],
    seoTitle:
      "Dental Implants Consultation | SmileCraft Dental Studio Hyderabad",
    seoDescription:
      "Understand staged dental implants planning and restorative walkthroughs at SmileCraft Dental Studio (Hyderabad portfolio showcase).",
    iconName: "Layers",
  },
  {
    id: "teeth-whitening",
    name: "Teeth Whitening",
    category: "Cosmetic & Alignment",
    shortDescription:
      "Controlled in-studio shade brightening consultations tailored for low post-visit sensitivity.",
    overview:
      "Pre-checked brightening designed to address everyday coffee, tea, and food staining under clinician supervision.",
    educationalSummary:
      "Supervised teeth whitening begins with an enamel and restoration check because existing crowns or composite fillings do not lighten like natural enamel. Protective gum barriers and buffered gels are selected with sensitivity history in mind.",
    typicalDuration: "45–60 mins (Est. Demo)",
    samplePriceRange: "Sample range: ₹7,500 – ₹14,000 (Demo)",
    image: "/images/treatment-whitening.jpg",
    imageAlt:
      "Warm sunlit portrait showing a healthy natural smile in a boutique interior setting (licensed demo photography)",
    visitSteps: [
      "Baseline tooth shade check and enamel sensitivity screening",
      "Protective gum barrier application and supervised cycle",
      "Practical food and aftercare tips to preserve brightness",
    ],
    faqs: [
      {
        question: "Does whitening alter existing tooth-colored fillings?",
        answer:
          "Whitening gels only lighten natural tooth enamel; existing veneers, crowns, or fillings maintain their original shade.",
      },
      {
        question: "Is temporary sensitivity normal after brightening?",
        answer:
          "Some individuals experience mild, brief temperature sensitivity for a day or two; clinicians review desensitizing steps beforehand.",
      },
    ],
    seoTitle:
      "Teeth Whitening Consultation | SmileCraft Dental Studio Hyderabad",
    seoDescription:
      "Learn about supervised teeth whitening consultations and sensitivity checks at SmileCraft Dental Studio (Hyderabad portfolio showcase).",
    iconName: "Sun",
  },
  {
    id: "cosmetic-dentistry",
    name: "Cosmetic Dentistry",
    category: "Cosmetic & Alignment",
    shortDescription:
      "Natural-looking smile proportion planning, porcelain veneers, and conservative bonding consultations.",
    overview:
      "Collaborative aesthetic planning focused on balanced proportions, natural tooth shade, and enamel preservation.",
    educationalSummary:
      "Cosmetic dentistry blends dental health with visual harmony. Options range from minimally invasive composite edge bonding and recontouring to crafted porcelain veneers—always emphasizing functional bite balance and conservative enamel care.",
    typicalDuration: "45–60 mins (Est. Demo)",
    samplePriceRange: "Sample range: ₹3,500 – ₹12,000+ (Demo)",
    image: "/images/treatment-cosmetic.jpg",
    imageAlt:
      "Porcelain shade guide matched beside a ceramic dental arch model on a sunlit studio desk (demo visual)",
    visitSteps: [
      "Smile proportion discussion and natural shade mapping",
      "Comparison of conservative composite bonding vs. veneers",
      "Mock-up preview before final shade customization",
    ],
    faqs: [
      {
        question: "What is the difference between composite bonding and veneers?",
        answer:
          "Composite bonding sculpts tooth-colored resin directly onto enamel—often with minimal preparation—while veneers are thin custom porcelain shells crafted in a dental lab.",
      },
      {
        question: "Will teeth look unnaturally bright after cosmetic care?",
        answer:
          "Shade planning focuses on natural enamel translucency and lifelike proportions suited to each individual's features.",
      },
    ],
    seoTitle:
      "Cosmetic Dentistry & Smile Design | SmileCraft Dental Studio Hyderabad",
    seoDescription:
      "Overview of conservative cosmetic dentistry, bonding, and veneer consultations at SmileCraft Dental Studio (Hyderabad portfolio showcase).",
    iconName: "Smile",
  },
  {
    id: "pediatric-dentistry",
    name: "Pediatric Dentistry",
    category: "Pediatric",
    shortDescription:
      "Calm, friendly check-ups and preventive habits tailored gently for children and teens.",
    overview:
      "Welcoming, unhurried visits designed to help young visitors feel safe while building positive lifelong dental habits.",
    educationalSummary:
      "Pediatric dental care introduces children to clinic spaces gently through clear, kid-friendly explanations. Visits track jaw growth, baby tooth transition, pit-and-fissure protection, and upbeat daily brushing habits alongside parents.",
    typicalDuration: "30 mins (Est. Demo)",
    samplePriceRange: "Sample range: ₹500 – ₹1,200 (Demo)",
    image: "/images/treatment-pediatric.jpg",
    imageAlt:
      "Daylight-filled child-friendly dental check-up suite with soft pastel teal chair and warm oak shelving (demo interior)",
    visitSteps: [
      "Warm, unhurried studio orientation at the child's comfort pace",
      "Gentle tooth count, growth check, and mild polishing",
      "Parent-friendly brushing, fluoride, and snack-timing tips",
    ],
    faqs: [
      {
        question: "How does a gentle first visit help anxious children?",
        answer:
          "Using explain-and-show demonstrations lets children see mirrors and air brushes calmly before any check-up begins, building lasting confidence.",
      },
      {
        question: "Why check primary (milk) teeth if they eventually fall out?",
        answer:
          "Healthy primary teeth support clear speech, comfortable chewing, and natural spacing for incoming permanent teeth.",
      },
    ],
    seoTitle:
      "Pediatric Dentistry & Kids Check-Ups | SmileCraft Dental Studio Hyderabad",
    seoDescription:
      "Child-friendly preventive pediatric dental check-ups at SmileCraft Dental Studio (Hyderabad portfolio showcase).",
    iconName: "Baby",
  },
  {
    id: "dental-crowns",
    name: "Dental Crowns",
    category: "Restorative",
    shortDescription:
      "Custom zirconia and layered ceramic crowns crafted to reinforce weakened teeth cleanly.",
    overview:
      "Protective full-coverage crown consultations focused on natural shade matching, bite comfort, and durability.",
    educationalSummary:
      "A dental crown encloses the visible portion of a tooth that has experienced extensive fractures, large worn fillings, or prior root canal therapy. Modern digital impressions and shaded ceramics aim to restore chewing strength seamlessly.",
    typicalDuration: "45–60 mins consult (Est. Demo)",
    samplePriceRange: "Sample range: ₹6,000 – ₹14,000 (Demo)",
    image: "/images/treatment-crowns.jpg",
    imageAlt:
      "Monolithic zirconia and layered porcelain dental crowns displayed on frosted glass over navy slate (demo macro shot)",
    visitSteps: [
      "Structural assessment of remaining tooth walls and bite contact",
      "Digital scan preparation and ceramic vs. zirconia comparison",
      "Shade matching and protective temporary fit walkthrough",
    ],
    faqs: [
      {
        question: "What materials are commonly discussed for dental crowns?",
        answer:
          "Clinicians commonly compare monolithic zirconia (valued for back-tooth strength) with layered glass-ceramics (often used where high anterior translucency is preferred).",
      },
      {
        question: "How long does crown fabrication typically involve?",
        answer:
          "Most custom lab crowns involve two structured stages: digital scan/preparation with a protective temporary cap, followed by final fitting after lab craftsmanship.",
      },
    ],
    seoTitle:
      "Dental Crowns & Ceramic Restorations | SmileCraft Dental Studio Hyderabad",
    seoDescription:
      "Explore porcelain and zirconia dental crown consultations at SmileCraft Dental Studio (Hyderabad portfolio showcase).",
    iconName: "Crown",
  },
];

export const DENTISTS: DentistProfile[] = [
  {
    id: "dentist-1",
    name: "Dr. [Placeholder Name 01]",
    placeholderTag: "Fictional Demo Profile",
    focusArea: "General & Restorative Dentistry",
    credentialsPlaceholder: "Dental degree & council registration pending verification",
    experiencePlaceholder: "Clinical experience details pending verification",
    languages: ["English", "Telugu", "Hindi"],
    bio: "Placeholder clinician bio highlighting an unhurried, transparent approach to routine examinations, restorative planning, and patient communication.",
    extendedBio:
      "This portfolio placeholder profile illustrates how a lead general & restorative dentist bio will be structured once clinic verification is complete. Emphasizes listening before clinical checks, conservative enamel care, and clear chairside visual walkthroughs.",
    image: "/images/dentist-1.jpg",
    imageAlt:
      "Placeholder stock portrait representing Clinician 01 in navy clinical attire",
    availabilityNote: "Mon – Sat • Morning & Evening (Demo)",
    consultationHoursDemo: "09:30 AM – 06:30 PM (Monday to Saturday • Sample Schedule)",
    clinicalFocusTopics: [
      "Preventive Oral Check-Ups & Gum Health",
      "Tooth-Colored Restorations & Dental Crowns",
      "Written Care Estimates & Digital Screen Walkthroughs",
    ],
    associatedTreatmentIds: [
      "general-dentistry",
      "teeth-cleaning",
      "dental-crowns",
      "teeth-whitening",
    ],
  },
  {
    id: "dentist-2",
    name: "Dr. [Placeholder Name 02]",
    placeholderTag: "Fictional Demo Profile",
    focusArea: "Endodontics & Implant Planning",
    credentialsPlaceholder: "Specialist degree & registration pending verification",
    experiencePlaceholder: "Specialist experience details pending verification",
    languages: ["English", "Hindi", "Telugu"],
    bio: "Placeholder clinician bio highlighting structured root canal workflows, digital imaging walkthroughs, and staged implant restorative planning.",
    extendedBio:
      "This portfolio placeholder profile demonstrates how endodontic and implantology consultation specialists are presented cleanly to prospective patients—focusing on microscope-guided endodontics, 3D CBCT diagnostics, and comfort-first pacing.",
    image: "/images/dentist-2.jpg",
    imageAlt:
      "Placeholder stock portrait representing Clinician 02 in white clinical coat",
    availabilityNote: "Tue – Sat • Afternoon & Evening (Demo)",
    consultationHoursDemo: "11:00 AM – 08:00 PM (Tuesday to Saturday • Sample Schedule)",
    clinicalFocusTopics: [
      "Microscope-Assisted Root Canal Consultations",
      "3D CBCT Assessment for Dental Implants",
      "Post-Endodontic Crown & Tooth Preservation Planning",
    ],
    associatedTreatmentIds: [
      "root-canal",
      "dental-implants",
      "dental-crowns",
      "general-dentistry",
    ],
  },
  {
    id: "dentist-3",
    name: "Dr. [Placeholder Name 03]",
    placeholderTag: "Fictional Demo Profile",
    focusArea: "Orthodontics & Pediatric Care",
    credentialsPlaceholder: "Orthodontic / pediatric credential pending verification",
    experiencePlaceholder: "Clinical experience details pending verification",
    languages: ["English", "Telugu", "Hindi"],
    bio: "Placeholder clinician bio highlighting gentle alignment consultations, clear aligners & braces planning, and child-friendly preventive visits.",
    extendedBio:
      "This portfolio placeholder profile illustrates a calm, bilingual family dentist focusing on teen and adult bite alignment, removable clear aligner planning, and reassuring pediatric orientation visits for young children.",
    image: "/images/dentist-3.jpg",
    imageAlt:
      "Placeholder stock portrait representing Clinician 03 in teal clinical scrubs",
    availabilityNote: "Mon – Sat • Morning & Afternoon (Demo)",
    consultationHoursDemo: "09:30 AM – 05:30 PM (Mon, Tue, Thu–Sat • Sample Schedule)",
    clinicalFocusTopics: [
      "Clear Aligners & Ceramic Braces Consultations",
      "Pediatric Tell-Show-Do Preventive Visits",
      "Digital Bite Mapping & Retention Guidance",
    ],
    associatedTreatmentIds: [
      "braces",
      "clear-aligners",
      "pediatric-dentistry",
      "cosmetic-dentistry",
    ],
  },
];

export const WHY_CHOOSE_US: WhyChooseUsItem[] = [
  {
    id: "hygiene",
    title: "Visible Sterilization Protocols",
    description:
      "Dedicated instrument sterilization workflows and sealed pouch preparation designed for complete peace of mind.",
    iconName: "ShieldPlus",
  },
  {
    id: "transparent-estimates",
    title: "Upfront Written Estimates",
    description:
      "Clear treatment options and itemized fee walkthroughs before you decide on any procedure—no surprise add-ons.",
    iconName: "FileCheck2",
  },
  {
    id: "digital-workflow",
    title: "Digital Imaging Walkthroughs",
    description:
      "Chairside screen previews help you see exactly what your dentist sees, making every recommendation easy to follow.",
    iconName: "ScanLine",
  },
  {
    id: "flexible-hours",
    title: "Evening & Weekend Availability",
    description:
      "Designed around Hyderabad work and school schedules, with early morning, post-work, and weekend demo slots.",
    iconName: "Clock",
  },
  {
    id: "calm-studio",
    title: "Unhurried Studio Atmosphere",
    description:
      "Acoustic-softened treatment suites, natural daylight, and respectful pacing tailored for anxious visitors.",
    iconName: "HeartHandshake",
  },
  {
    id: "multilingual",
    title: "Multilingual Care Conversations",
    description:
      "Consult comfortably in English, Telugu, or Hindi so every question and aftercare note feels effortless.",
    iconName: "Languages",
  },
];

export const FAQS: FaqItem[] = [
  {
    id: "faq-1",
    category: "Appointments",
    question: "Is this appointment booking form connected to a live clinic system?",
    answer:
      "No. This portfolio demonstration website uses fictional demo dates, sample practitioner profiles, and browser localStorage only. No real patient information is transmitted to a clinic or database.",
  },
  {
    id: "faq-2",
    category: "Appointments",
    question: "How do rescheduling or cancellations work in this demo?",
    answer:
      "Any appointment request created in the single-screen booking popup receives a unique SC-DEMO reference and appears in the browser-local /demo-admin portal where statuses can be approved, rejected, cancelled, or rescheduled for demonstration.",
  },
  {
    id: "faq-3",
    category: "General Dental Care",
    question: "What happens during a first consultation visit at a dental studio?",
    answer:
      "A typical first visit includes a relaxed conversation about your goals, an oral check-up, digital imaging if clinically indicated, and a clear written summary of options.",
  },
  {
    id: "faq-4",
    category: "General Dental Care",
    question: "When should a tooth sensitivity or discomfort symptom be evaluated?",
    answer:
      "Any persistent discomfort, swelling, or sensitivity should always be evaluated in person by a licensed dentist rather than relying on online information.",
  },
  {
    id: "faq-5",
    category: "Dental Treatments",
    question: "How are treatment fees and options explained beforehand?",
    answer:
      "In the SmileCraft care workflow, patients receive an itemized walkthrough of suitable treatment options, expected visit durations, and transparent fee ranges prior to starting any procedure.",
  },
  {
    id: "faq-6",
    category: "Dental Treatments",
    question: "Do you showcase both traditional braces and clear aligner consultations?",
    answer:
      "Yes. Both Ceramic/Metal Braces and Clear Aligners have dedicated informational guides and consultation coverage with our orthodontic specialists.",
  },
  {
    id: "faq-7",
    category: "Patient Experience",
    question: "At what age should children visit for pediatric dental check-ups?",
    answer:
      "Preventive pediatric check-ups are commonly welcomed from early childhood onward, with gentle, explain-and-show orientation tailored to keep young visitors relaxed.",
  },
  {
    id: "faq-8",
    category: "Patient Experience",
    question: "Which languages are supported during consultations in the demo roster?",
    answer:
      "Placeholder clinician profiles list English, Telugu, and Hindi to reflect multilingual communication readiness in Hyderabad.",
  },
  {
    id: "faq-9",
    category: "Clinic Information",
    question: "What are the clinic timings shown in this portfolio showcase?",
    answer:
      "Sample clinic hours are configured as Monday through Saturday from 9:30 AM to 8:00 PM (with Sunday by appointment or closed), editable in clinicConfig.ts once live hours are verified.",
  },
  {
    id: "faq-10",
    category: "Clinic Information",
    question: "Where will verified clinic address, phone, WhatsApp, and directions appear?",
    answer:
      "Once an authorized clinic supplies verified contact details and a Google Maps embed URL in src/config/clinicConfig.ts, live Call, WhatsApp, Directions, and interactive map frames activate automatically.",
  },
];

export const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: "gal-lounge",
    title: "Sunlit Studio Reception Lounge",
    category: "Clinic Interior",
    caption:
      "Demo photography representing an acoustic-softened welcome lounge with oak cabinetry and calm seating.",
    image: "/images/hero-clinic.jpg",
    alt: "Bright boutique dental clinic reception lounge with oak desk, navy chairs, and teal glass dividers (demo photo)",
  },
  {
    id: "gal-operatory",
    title: "Natural-Light Treatment Operatory",
    category: "Clinic Interior",
    caption:
      "Demo operatory interior illustrating uncluttered ergonomics and calming indoor daylight.",
    image: "/images/about-studio.jpg",
    alt: "Modern dental treatment operatory suite with ergonomic white chair and soft teal lighting (demo photo)",
  },
  {
    id: "gal-pediatric-suite",
    title: "Calm Pediatric Check-Up Suite",
    category: "Clinic Interior",
    caption:
      "Warm, welcoming pediatric room concept free of visual clinical clutter.",
    image: "/images/treatment-pediatric.jpg",
    alt: "Bright pediatric dental check-up room with soft blue chair and natural wood shelving (demo photo)",
  },
  {
    id: "gal-sterilization",
    title: "Sealed Sterilization & Autoclave Bay",
    category: "Dental Equipment",
    caption:
      "Structured sterilization zone displaying autoclaved sealed instrument pouches and clean trays.",
    image: "/images/gallery-sterilization.jpg",
    alt: "Hospital-grade stainless steel dental autoclave and neatly organized sealed sterilization pouches (demo photo)",
  },
  {
    id: "gal-microscope",
    title: "Endodontic Microscope & Screen Bay",
    category: "Dental Equipment",
    caption:
      "Precision magnification unit paired with chairside imaging diagnostics for root canal consultations.",
    image: "/images/treatment-root-canal.jpg",
    alt: "Modern endodontic operatory with precision ceiling dental microscope and molar scan monitor (demo photo)",
  },
  {
    id: "gal-aligners-tray",
    title: "3D-Planned Clear Aligner System",
    category: "Dental Equipment",
    caption:
      "Removable transparent orthodontic aligner trays modeled for discreet everyday alignment.",
    image: "/images/treatment-aligners.jpg",
    alt: "Clear orthodontic aligner trays beside matte white storage case on travertine surface (demo photo)",
  },
  {
    id: "gal-team-1",
    title: "Restorative & General Lead (Placeholder)",
    category: "Dental Team",
    caption:
      "Fictional demo clinician profile portrait used to preview multi-specialist clinic directories.",
    image: "/images/dentist-1.jpg",
    alt: "Demo placeholder portrait of female clinician in navy clinical attire",
  },
  {
    id: "gal-team-2",
    title: "Endodontic & Implant Lead (Placeholder)",
    category: "Dental Team",
    caption:
      "Fictional demo clinician profile portrait focusing on calm endodontic and restorative planning.",
    image: "/images/dentist-2.jpg",
    alt: "Demo placeholder portrait of male clinician in crisp white lab coat",
  },
  {
    id: "gal-team-3",
    title: "Orthodontic & Pediatric Lead (Placeholder)",
    category: "Dental Team",
    caption:
      "Fictional demo clinician profile portrait representing alignment and pediatric check-ups.",
    image: "/images/dentist-3.jpg",
    alt: "Demo placeholder portrait of female clinician in teal clinical scrubs",
  },
  {
    id: "gal-consult-walkthrough",
    title: "Tablet Scan Consultation Conversation",
    category: "Smile Gallery",
    caption:
      "Collaborative consultation flow sitting eye-to-eye at an open studio desk prior to chairside procedures.",
    image: "/images/gallery-consult-lounge.jpg",
    alt: "Dentist and patient seated at a sunlit oak table discussing a digital tooth scan on a tablet (demo photo)",
  },
  {
    id: "gal-confident-smile",
    title: "Calm Natural Smile Outcome Concept",
    category: "Smile Gallery",
    caption:
      "Licensed demo photography representing relaxed visitor comfort after preventive & brightening care.",
    image: "/images/treatment-whitening.jpg",
    alt: "Warm natural portrait of a smiling South Asian young adult in soft daylight (demo photo)",
  },
  {
    id: "gal-crowns-ceramic",
    title: "Monolithic Zirconia & Porcelain Crowns",
    category: "Dental Care",
    caption:
      "Macro showcase of shade-matched restorative ceramics prepared for durability and natural aesthetics.",
    image: "/images/treatment-crowns.jpg",
    alt: "Zirconia and porcelain dental crowns resting on frosted glass laboratory tray (demo photo)",
  },
  {
    id: "gal-hygiene-tools",
    title: "Ultrasonic Preventive Scaling Setup",
    category: "Dental Care",
    caption:
      "Clean instrument preparation for gentle scaling, interdental rinsing, and polishing visits.",
    image: "/images/treatment-cleaning.jpg",
    alt: "Ultrasonic scaler handpiece and mirror next to glass cup in bright dental suite (demo photo)",
  },
  {
    id: "gal-cosmetic-shades",
    title: "Custom Veneer & Shade Mapping",
    category: "Dental Care",
    caption:
      "Conservative shade matching tools helping visitors preview balanced enamel proportions.",
    image: "/images/treatment-cosmetic.jpg",
    alt: "Porcelain veneer shade guide held next to ceramic dental arch model (demo photo)",
  },
];

export const SAMPLE_PATIENT_REVIEWS: SampleReview[] = [
  {
    id: "rev-1",
    reviewerName: "Ananya R. (Sample Demo)",
    treatmentLabel: "Teeth Cleaning & General Consult",
    rating: 5,
    visitTypeDemo: "Sample UI Testimonial",
    quote:
      "I appreciated how calmly every scan was explained before touching any instrument. Seeing the written fee range upfront removed all usual clinic stress.",
  },
  {
    id: "rev-2",
    reviewerName: "Karthik M. (Sample Demo)",
    treatmentLabel: "Root Canal Consultation",
    rating: 5,
    visitTypeDemo: "Sample UI Testimonial",
    quote:
      "Clean, quiet treatment room with clear imaging explanations at every step. Having post-visit guidance written down made recovery planning effortless.",
  },
  {
    id: "rev-3",
    reviewerName: "Priya & Aarav S. (Sample Demo)",
    treatmentLabel: "Pediatric Dentistry",
    rating: 5,
    visitTypeDemo: "Sample UI Testimonial",
    quote:
      "Our child was usually nervous around clinics, yet the unhurried orientation and friendly walkthrough made this visit surprisingly relaxed.",
  },
  {
    id: "rev-4",
    reviewerName: "Rohan V. (Sample Demo)",
    treatmentLabel: "Clear Aligners Consultation",
    rating: 5,
    visitTypeDemo: "Sample UI Testimonial",
    quote:
      "Being able to compare aligner wear routines side-by-side with ceramic braces helped me make an informed choice without feeling rushed.",
  },
  {
    id: "rev-5",
    reviewerName: "Divya K. (Sample Demo)",
    treatmentLabel: "Teeth Whitening & Cosmetic Review",
    rating: 5,
    visitTypeDemo: "Sample UI Testimonial",
    quote:
      "Loved the realistic shade discussion and sensitivity screening first—the focus stayed on a natural healthy brightness rather than an artificial look.",
  },
  {
    id: "rev-6",
    reviewerName: "Siddharth N. (Sample Demo)",
    treatmentLabel: "Dental Implants Consultation",
    rating: 5,
    visitTypeDemo: "Sample UI Testimonial",
    quote:
      "Clear stage-by-stage timeline breakdown from 3D scan through crown fitting made the entire restorative roadmap easy to follow.",
  },
];

export const DEMO_TIME_SLOTS = {
  Morning: ["09:30 AM", "10:15 AM", "11:00 AM", "11:45 AM"],
  Afternoon: ["01:30 PM", "02:30 PM", "03:30 PM", "04:15 PM"],
  Evening: ["05:30 PM", "06:15 PM", "07:00 PM", "07:30 PM"],
};

export interface NeedSelectorOption {
  id: string;
  label: string;
  shortHint: string;
  treatmentId: string;
  nonDiagnosticNote: string;
  iconName: "ShieldCheck" | "Sparkles" | "ScanFace" | "Layers" | "Baby";
}

export const NEED_SELECTOR_OPTIONS: NeedSelectorOption[] = [
  {
    id: "tooth-pain",
    label: "Tooth pain",
    shortHint: "Sensitivity or discomfort evaluation",
    treatmentId: "root-canal",
    nonDiagnosticNote:
      "An in-person check and digital X-ray help a dentist assess tooth pain, sensitivity, or deep decay safely before recommending care.",
    iconName: "ShieldCheck",
  },
  {
    id: "cleaning",
    label: "Cleaning",
    shortHint: "Routine scaling & gum care",
    treatmentId: "teeth-cleaning",
    nonDiagnosticNote:
      "Gentle ultrasonic scaling and surface polishing support everyday gum comfort and help clear plaque or coffee stains.",
    iconName: "Sparkles",
  },
  {
    id: "straighten-teeth",
    label: "Straighten teeth",
    shortHint: "Clear aligners & braces review",
    treatmentId: "clear-aligners",
    nonDiagnosticNote:
      "Compare removable clear aligners and traditional braces side by side after a digital bite evaluation with a clinician.",
    iconName: "ScanFace",
  },
  {
    id: "missing-tooth",
    label: "Missing tooth",
    shortHint: "Implant & crown planning",
    treatmentId: "dental-implants",
    nonDiagnosticNote:
      "A staged consultation reviews 3D imaging, bone support, and natural-looking tooth replacement options such as implants or bridges.",
    iconName: "Layers",
  },
  {
    id: "child-visit",
    label: "Child's visit",
    shortHint: "Gentle pediatric check-ups",
    treatmentId: "pediatric-dentistry",
    nonDiagnosticNote:
      "Friendly tell-show-do check-ups check baby and permanent tooth development while helping young visitors feel at ease.",
    iconName: "Baby",
  },
];
