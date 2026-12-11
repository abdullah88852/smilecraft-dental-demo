"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Pencil, Clock, Languages, X, BadgeInfo } from "lucide-react";
import type {
  AdminDentist,
  DentistAvailabilityStatus,
} from "@/data/adminMockData";
import { DentistAvailabilityBadge } from "./StatusBadge";

interface DentistManagementProps {
  dentists: AdminDentist[];
  onAddDentist: (dentist: Omit<AdminDentist, "id">) => void;
  onUpdateDentist: (
    id: string,
    updates: Partial<Omit<AdminDentist, "id">>
  ) => void;
}

const AVAILABILITY_OPTIONS: DentistAvailabilityStatus[] = [
  "Available",
  "Busy / Limited",
  "On Leave (Demo)",
];

function getInitials(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9\s]/g, "").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "DR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function DentistManagement({
  dentists,
  onAddDentist,
  onUpdateDentist,
}: DentistManagementProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDentist, setEditingDentist] = useState<AdminDentist | null>(
    null
  );
  const [name, setName] = useState("");
  const [specialisation, setSpecialisation] = useState("");
  const [workingHours, setWorkingHours] = useState(
    "09:30 AM – 06:30 PM • Mon–Sat"
  );
  const [availability, setAvailability] =
    useState<DentistAvailabilityStatus>("Available");
  const [languagesText, setLanguagesText] = useState("English, Telugu, Hindi");
  const [formError, setFormError] = useState("");

  const openAddModal = () => {
    setEditingDentist(null);
    setName("");
    setSpecialisation("");
    setWorkingHours("09:30 AM – 06:30 PM • Mon–Sat");
    setAvailability("Available");
    setLanguagesText("English, Telugu, Hindi");
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (d: AdminDentist) => {
    setEditingDentist(d);
    setName(d.name);
    setSpecialisation(d.specialisation);
    setWorkingHours(d.workingHours);
    setAvailability(d.availability);
    setLanguagesText(d.languages.join(", "));
    setFormError("");
    setModalOpen(true);
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setFormError("Please enter a fictional dentist name.");
      return;
    }
    if (specialisation.trim().length < 2) {
      setFormError("Please enter a specialisation.");
      return;
    }

    const langs = languagesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingDentist) {
      onUpdateDentist(editingDentist.id, {
        name: name.trim(),
        specialisation: specialisation.trim(),
        workingHours: workingHours.trim() || "09:30 AM – 06:30 PM • Mon–Sat",
        availability,
        languages: langs.length > 0 ? langs : ["English"],
      });
    } else {
      onAddDentist({
        name: name.trim(),
        specialisation: specialisation.trim(),
        qualificationPlaceholder:
          "Fictional demo entry (credentials placeholder)",
        workingHours: workingHours.trim() || "09:30 AM – 06:30 PM • Mon–Sat",
        availability,
        photo: "",
        languages: langs.length > 0 ? langs : ["English"],
      });
    }

    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
            Clinician Roster • DEMO DATA
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            Dentist{" "}
            <span className="font-serif italic font-normal text-teal-600">
              Management
            </span>
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Add or edit fictional dentist cards and toggle availability in local
            frontend state.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-navy-900 text-white text-xs sm:text-sm font-bold hover:bg-teal-700 transition-colors self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4 text-teal-300" aria-hidden="true" />
          <span>Add Fictional Dentist</span>
        </button>
      </div>

      {/* Dentist Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
        {dentists.map((dentist) => (
          <article
            key={dentist.id}
            className="rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-sm overflow-hidden flex flex-col justify-between"
          >
            <div>
              {/* Photo or Initials Header */}
              <div className="relative h-44 sm:h-48 bg-gradient-to-br from-navy-900 via-navy-800 to-teal-700 flex items-center justify-center overflow-hidden">
                {dentist.photo ? (
                  <Image
                    src={dentist.photo}
                    alt={`Demo profile photo of ${dentist.name}`}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover object-top"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center text-white text-2xl font-extrabold">
                    {getInitials(dentist.name)}
                  </div>
                )}

                <div className="absolute top-3 left-3">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-navy-900/85 backdrop-blur-sm text-white text-[11px] font-semibold">
                    <BadgeInfo className="w-3 h-3 text-teal-300" />
                    Demo Profile
                  </span>
                </div>

                <div className="absolute top-3 right-3">
                  <DentistAvailabilityBadge availability={dentist.availability} />
                </div>
              </div>

              <div className="p-5 space-y-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                    {dentist.specialisation}
                  </p>
                  <h2 className="text-lg font-extrabold text-navy-900 mt-0.5">
                    {dentist.name}
                  </h2>
                  <p className="text-xs text-slate-500 italic">
                    {dentist.qualificationPlaceholder}
                  </p>
                </div>

                <div className="space-y-1.5 text-xs text-slate-600 pt-1">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-teal-600 shrink-0" />
                    <span>{dentist.workingHours}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Languages className="w-4 h-4 text-teal-600 shrink-0" />
                    <span>{dentist.languages.join(", ")}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
              <select
                aria-label={`Availability for ${dentist.name}`}
                value={dentist.availability}
                onChange={(e) =>
                  onUpdateDentist(dentist.id, {
                    availability: e.target.value as DentistAvailabilityStatus,
                  })
                }
                className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-navy-900 focus:outline-none focus:border-teal-600"
              >
                {AVAILABILITY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => openEditModal(dentist)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-teal-50 text-teal-800 border border-teal-200 text-xs font-bold hover:bg-navy-900 hover:text-white hover:border-navy-900 transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Edit</span>
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Add / Edit Fictional Dentist Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setModalOpen(false)}
          >
            <motion.form
              role="dialog"
              aria-modal="true"
              aria-labelledby="dentist-modal-title"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              onSubmit={handleSave}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl bg-white border border-slate-200 p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                    Frontend State Demo
                  </span>
                  <h3
                    id="dentist-modal-title"
                    className="text-xl font-extrabold text-navy-900 mt-0.5"
                  >
                    {editingDentist
                      ? "Edit Fictional Dentist"
                      : "Add Fictional Dentist"}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close dentist modal"
                  className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="dentist-name-input"
                    className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1"
                  >
                    Dentist Name (Demo)
                  </label>
                  <input
                    id="dentist-name-input"
                    type="text"
                    placeholder="e.g., Dr. [Placeholder Name 04]"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:border-teal-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="dentist-spec-input"
                    className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1"
                  >
                    Specialisation
                  </label>
                  <input
                    id="dentist-spec-input"
                    type="text"
                    placeholder="e.g., Cosmetic & Prosthodontics"
                    value={specialisation}
                    onChange={(e) => setSpecialisation(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:border-teal-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="dentist-hours-input"
                    className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1"
                  >
                    Working Hours
                  </label>
                  <input
                    id="dentist-hours-input"
                    type="text"
                    value={workingHours}
                    onChange={(e) => setWorkingHours(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:border-teal-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="dentist-avail-input"
                      className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1"
                    >
                      Availability
                    </label>
                    <select
                      id="dentist-avail-input"
                      value={availability}
                      onChange={(e) =>
                        setAvailability(
                          e.target.value as DentistAvailabilityStatus
                        )
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-navy-900 focus:outline-none focus:border-teal-600"
                    >
                      {AVAILABILITY_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="dentist-lang-input"
                      className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1"
                    >
                      Languages
                    </label>
                    <input
                      id="dentist-lang-input"
                      type="text"
                      value={languagesText}
                      onChange={(e) => setLanguagesText(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-navy-900 focus:outline-none focus:border-teal-600"
                    />
                  </div>
                </div>
              </div>

              {formError && (
                <p
                  role="alert"
                  className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2"
                >
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-navy-900 text-white text-sm font-bold hover:bg-teal-700 cursor-pointer"
                >
                  {editingDentist ? "Save Changes" : "Add Dentist"}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
