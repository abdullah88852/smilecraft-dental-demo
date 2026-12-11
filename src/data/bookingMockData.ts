export interface BookingDentist {
  id: string;
  name: string;
  demoBadge: string;
  qualificationPlaceholder: string;
  specialisation: string;
  languages: string[];
  bio: string;
  image: string;
  imageAlt: string;
  /** Weekday numbers (0 = Sun, 6 = Sat) when this demo dentist is unavailable */
  unavailableWeekdays: number[];
}

export interface BookingTreatmentOption {
  id: string;
  /** Maps to home page TREATMENTS id if applicable */
  homeTreatmentId?: string;
  name: string;
  category: string;
  duration: string;
  description: string;
  iconName:
    | "Stethoscope"
    | "Sparkles"
    | "ShieldCheck"
    | "SlidersHorizontal"
    | "Layers"
    | "Sun"
    | "Smile"
    | "Baby"
    | "MessageSquarePlus"
    | "ScanFace"
    | "Crown";
}

export type PatientGender =
  | "Male"
  | "Female"
  | "Other"
  | "Prefer not to say";

export interface PatientDetails {
  fullName: string;
  mobileNumber: string;
  email: string;
  age?: string;
  gender?: PatientGender | "";
  guardianName?: string;
  minorGuardianConfirmed?: boolean;
  appointmentUpdatesConsent: boolean;
  followUpConsent: boolean;
}

export interface BookingDraft {
  dentistId: string | null;
  treatmentId: string | null;
  dateIso: string | null;
  timeSlot: string | null;
  patient: PatientDetails;
}

export const ANY_DENTIST_OPTION = {
  id: "any",
  name: "Any Available Dentist",
  specialisation: "First Available Studio Clinician",
  bio: "Our reception team matches your requested date with the earliest open dental specialist.",
};

export const BOOKING_DENTISTS: BookingDentist[] = [
  {
    id: "dentist-1",
    name: "Dr. [Placeholder Name 01]",
    demoBadge: "Demo Profile • Fictional",
    qualificationPlaceholder: "Verified qualification placeholder (BDS / MDS)",
    specialisation: "General & Restorative Dentistry",
    languages: ["English", "Telugu", "Hindi"],
    bio: "Fictional demo profile focused on routine check-ups, preventive care, and restorative treatment planning.",
    image: "/images/dentist-1.jpg",
    imageAlt:
      "Placeholder portrait of Dr. Placeholder Name 01 in navy clinical attire",
    unavailableWeekdays: [0], // Closed Sundays
  },
  {
    id: "dentist-2",
    name: "Dr. [Placeholder Name 02]",
    demoBadge: "Demo Profile • Fictional",
    qualificationPlaceholder: "Verified qualification placeholder (MDS)",
    specialisation: "Endodontics & Dental Implants",
    languages: ["English", "Hindi", "Telugu"],
    bio: "Fictional demo profile focused on root canal consultations, digital imaging walkthroughs, and implant planning.",
    image: "/images/dentist-2.jpg",
    imageAlt:
      "Placeholder portrait of Dr. Placeholder Name 02 in white clinical coat",
    unavailableWeekdays: [0, 1], // Off Sundays & Mondays (demo schedule)
  },
  {
    id: "dentist-3",
    name: "Dr. [Placeholder Name 03]",
    demoBadge: "Demo Profile • Fictional",
    qualificationPlaceholder: "Verified qualification placeholder (MDS)",
    specialisation: "Orthodontics & Pediatric Dentistry",
    languages: ["English", "Telugu", "Hindi"],
    bio: "Fictional demo profile focused on braces consultations, aligner planning, and calm pediatric visits.",
    image: "/images/dentist-3.jpg",
    imageAlt:
      "Placeholder portrait of Dr. Placeholder Name 03 in medical teal scrubs",
    unavailableWeekdays: [0, 3], // Off Sundays & Wednesdays (demo schedule)
  },
];

export const BOOKING_TREATMENTS: BookingTreatmentOption[] = [
  {
    id: "general-consultation",
    homeTreatmentId: "general-dentistry",
    name: "General Consultation",
    category: "Preventive",
    duration: "30 mins (Est.)",
    description:
      "Routine oral check-up, digital review, and transparent care planning.",
    iconName: "Stethoscope",
  },
  {
    id: "dental-cleaning",
    homeTreatmentId: "teeth-cleaning",
    name: "Teeth Cleaning",
    category: "Preventive",
    duration: "40 mins (Est.)",
    description:
      "Ultrasonic scaling and gentle surface polishing for gum hygiene.",
    iconName: "Sparkles",
  },
  {
    id: "root-canal-consultation",
    homeTreatmentId: "root-canal",
    name: "Root Canal Consultation",
    category: "Restorative",
    duration: "45 mins (Est.)",
    description:
      "Focused tooth evaluation and endodontic treatment walkthrough.",
    iconName: "ShieldCheck",
  },
  {
    id: "braces-consultation",
    homeTreatmentId: "braces",
    name: "Dental Braces Consultation",
    category: "Orthodontics",
    duration: "45 mins (Est.)",
    description:
      "Alignment review covering ceramic, metal braces, and aligner pathways.",
    iconName: "SlidersHorizontal",
  },
  {
    id: "dental-implant-consultation",
    homeTreatmentId: "dental-implants",
    name: "Dental Implants Consultation",
    category: "Restorative",
    duration: "45 mins (Est.)",
    description:
      "Staged tooth replacement assessment with imaging overview.",
    iconName: "Layers",
  },
  {
    id: "teeth-whitening",
    homeTreatmentId: "teeth-whitening",
    name: "Teeth Whitening",
    category: "Cosmetic",
    duration: "50 mins (Est.)",
    description:
      "Shade check and controlled in-studio brightening consultation.",
    iconName: "Sun",
  },
  {
    id: "cosmetic-dentistry",
    homeTreatmentId: "cosmetic-dentistry",
    name: "Cosmetic Dentistry",
    category: "Cosmetic",
    duration: "45 mins (Est.)",
    description:
      "Veneer, crown aesthetics, and natural-proportion smile discussion.",
    iconName: "Smile",
  },
  {
    id: "pediatric-dental-consultation",
    homeTreatmentId: "pediatric-dentistry",
    name: "Pediatric Dental Consultation",
    category: "Pediatric",
    duration: "30 mins (Est.)",
    description:
      "Gentle, child-friendly check-up and preventive habit guidance.",
    iconName: "Baby",
  },
  {
    id: "other",
    name: "Other",
    category: "General Inquiry",
    duration: "30 mins (Est.)",
    description:
      "General dental question, clear aligners, crowns, or second opinion.",
    iconName: "MessageSquarePlus",
  },
];

export const BASE_TIME_SLOTS: Array<{
  time: string;
  hour24: number;
  minute: number;
  period: "Morning" | "Afternoon";
}> = [
  { time: "10:00 AM", hour24: 10, minute: 0, period: "Morning" },
  { time: "10:30 AM", hour24: 10, minute: 30, period: "Morning" },
  { time: "11:00 AM", hour24: 11, minute: 0, period: "Morning" },
  { time: "11:30 AM", hour24: 11, minute: 30, period: "Morning" },
  { time: "12:00 PM", hour24: 12, minute: 0, period: "Afternoon" },
  { time: "02:00 PM", hour24: 14, minute: 0, period: "Afternoon" },
  { time: "02:30 PM", hour24: 14, minute: 30, period: "Afternoon" },
  { time: "03:00 PM", hour24: 15, minute: 0, period: "Afternoon" },
  { time: "04:00 PM", hour24: 16, minute: 0, period: "Afternoon" },
];
