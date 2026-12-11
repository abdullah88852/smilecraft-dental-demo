/**
 * Pure, isomorphic WhatsApp template metadata & message preview builders.
 * Contains zero credentials or Node-only APIs so client dashboards can render previews safely.
 */

export const FOLLOW_UP_TEMPLATES = [
  {
    id: "post_visit_followup_v1",
    label: "Post-Visit Care & Recovery Check-In",
    buildText: (name: string, dentist: string, date: string, clinic: string) =>
      `Hello ${name}, thank you for visiting ${clinic}. As advised during your consultation with ${dentist}, we are checking in on your comfort ahead of your optional review around ${date}. Reply to our desk or call us if you have questions.`,
  },
  {
    id: "hygiene_recall_followup_v1",
    label: "Preventive Hygiene Review Reminder",
    buildText: (name: string, dentist: string, date: string, clinic: string) =>
      `Hello ${name}, this is an optional follow-up from ${clinic} regarding your scheduled hygiene check-in on ${date} with ${dentist}. Please reply YES if you would like reception to reserve a slot.`,
  },
  {
    id: "aligner_orthodontic_checkin_v1",
    label: "Orthodontic / Treatment Progress Check-In",
    buildText: (name: string, dentist: string, date: string, clinic: string) =>
      `Hello ${name}, your follow-up review with ${dentist} at ${clinic} is noted for ${date}. Payment remains pay-at-clinic during your visit.`,
  },
] as const;
