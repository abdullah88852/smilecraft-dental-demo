"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
  type ReactNode,
} from "react";
import { MotionConfig } from "framer-motion";
import {
  createInitialAdminDentists,
  createInitialAdminTreatments,
  createInitialMockAppointments,
  createInitialNotificationLogs,
  DEFAULT_NOTIFICATION_SETTINGS,
  type AdminAppointment,
  type AdminAppointmentStatus,
  type AdminDentist,
  type AdminTreatment,
  type DemoNotificationRecord,
  type DemoNotificationSettings,
} from "@/data/adminMockData";
import { toLocalDateIso } from "@/lib/availability";
import {
  DEMO_STORAGE_KEYS,
  isValidAppointment,
  isValidDentist,
  isValidNotificationRecord,
  isValidNotificationSettings,
  isValidTreatment,
  safeLoadArrayFromStorage,
  safeLoadObjectFromStorage,
  safeSaveArrayToStorage,
  safeSaveObjectToStorage,
} from "@/lib/demoStorage";
import {
  buildSimulatedCancellationMessage,
  buildSimulatedConfirmationMessage,
  buildSimulatedReminderMessage,
  buildSimulatedRescheduleMessage,
  calculateDemoReminderSchedule,
  formatIstDateTime,
  generateDemoNotificationId,
  maskPhoneNumber,
} from "@/lib/notifications";

export interface NewDemoAppointmentInput {
  id: string;
  patientName: string;
  age?: number;
  gender?: string;
  guardianName?: string;
  requiresReceptionVerification?: boolean;
  phone: string;
  email?: string;
  dentistId: string;
  dentistName: string;
  treatmentId: string;
  treatmentName: string;
  dateIso: string;
  timeSlot: string;
  notes?: string;
  appointmentUpdatesConsent?: boolean;
  followUpConsent?: boolean;
  consentRecordedAtIso?: string;
  paymentMode?: string;
}

interface DemoClinicContextValue {
  appointments: AdminAppointment[];
  dentists: AdminDentist[];
  treatments: AdminTreatment[];
  notifications: DemoNotificationRecord[];
  notificationSettings: DemoNotificationSettings;
  lastSimulatedPreview: DemoNotificationRecord | null;
  dismissSimulatedPreview: () => void;
  todayIso: string;
  isStorageReady: boolean;
  storageRecoveryNotice: string | null;
  dismissStorageNotice: () => void;
  isBookingModalOpen: boolean;
  preferredDentistPreset: string | null;
  preferredTreatmentPreset: string | null;
  openBookingModal: (
    preferredDentistId?: string,
    preferredTreatmentId?: string
  ) => void;
  closeBookingModal: () => void;
  addDemoAppointment: (input: NewDemoAppointmentInput) => void;
  updateAppointmentStatus: (id: string, status: AdminAppointmentStatus) => void;
  rescheduleAppointment: (
    id: string,
    dateIso: string,
    timeSlot: string,
    dentistId?: string
  ) => void;
  addDentist: (dentist: Omit<AdminDentist, "id">) => void;
  updateDentist: (
    id: string,
    updates: Partial<Omit<AdminDentist, "id">>
  ) => void;
  toggleTreatmentActive: (id: string) => void;
  updateNotificationSettings: (
    updates: Partial<DemoNotificationSettings>
  ) => void;
  clearDemoData: () => void;
  resetDemoData: () => void;
}

const DemoClinicContext = createContext<DemoClinicContextValue | null>(null);

export function DemoClinicProvider({ children }: { children: ReactNode }) {
  const [todayIso] = useState<string>(() => toLocalDateIso(new Date()));
  const [appointments, setAppointments] = useState<AdminAppointment[]>(() =>
    createInitialMockAppointments(new Date())
  );
  const [dentists, setDentists] = useState<AdminDentist[]>(() =>
    createInitialAdminDentists()
  );
  const [treatments, setTreatments] = useState<AdminTreatment[]>(() =>
    createInitialAdminTreatments()
  );
  const [notifications, setNotifications] = useState<DemoNotificationRecord[]>(
    () => createInitialNotificationLogs(new Date())
  );
  const [notificationSettings, setNotificationSettings] =
    useState<DemoNotificationSettings>(DEFAULT_NOTIFICATION_SETTINGS);
  const [lastSimulatedPreview, setLastSimulatedPreview] =
    useState<DemoNotificationRecord | null>(null);

  const [isStorageReady, setIsStorageReady] = useState(false);
  const [storageRecoveryNotice, setStorageRecoveryNotice] = useState<
    string | null
  >(null);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [preferredDentistPreset, setPreferredDentistPreset] = useState<
    string | null
  >(null);
  const [preferredTreatmentPreset, setPreferredTreatmentPreset] = useState<
    string | null
  >(null);
  const hydratedRef = useRef(false);

  const openBookingModal = useCallback(
    (preferredDentistId?: string, preferredTreatmentId?: string) => {
      setPreferredDentistPreset(preferredDentistId || "any");
      setPreferredTreatmentPreset(preferredTreatmentId || null);
      setIsBookingModalOpen(true);
    },
    []
  );

  const closeBookingModal = useCallback(() => {
    setIsBookingModalOpen(false);
  }, []);

  // Hydrate safely from localStorage on client mount & subscribe to cross-tab updates
  useEffect(() => {
    const loadAllFromStorage = () => {
      const apptRes = safeLoadArrayFromStorage(
        DEMO_STORAGE_KEYS.appointments,
        isValidAppointment,
        () => createInitialMockAppointments(new Date())
      );
      const dentistRes = safeLoadArrayFromStorage(
        DEMO_STORAGE_KEYS.dentists,
        isValidDentist,
        () => createInitialAdminDentists()
      );
      const treatmentRes = safeLoadArrayFromStorage(
        DEMO_STORAGE_KEYS.treatments,
        isValidTreatment,
        () => createInitialAdminTreatments()
      );
      const notifRes = safeLoadArrayFromStorage(
        DEMO_STORAGE_KEYS.notifications,
        isValidNotificationRecord,
        () => createInitialNotificationLogs(new Date())
      );
      const settingsRes = safeLoadObjectFromStorage(
        DEMO_STORAGE_KEYS.notificationSettings,
        isValidNotificationSettings,
        () => ({ ...DEFAULT_NOTIFICATION_SETTINGS })
      );

      if (!apptRes.foundKey) {
        safeSaveArrayToStorage(DEMO_STORAGE_KEYS.appointments, apptRes.items);
      }
      if (!dentistRes.foundKey) {
        safeSaveArrayToStorage(DEMO_STORAGE_KEYS.dentists, dentistRes.items);
      }
      if (!treatmentRes.foundKey) {
        safeSaveArrayToStorage(DEMO_STORAGE_KEYS.treatments, treatmentRes.items);
      }
      if (!notifRes.foundKey) {
        safeSaveArrayToStorage(DEMO_STORAGE_KEYS.notifications, notifRes.items);
      }
      if (!settingsRes.foundKey) {
        safeSaveObjectToStorage(
          DEMO_STORAGE_KEYS.notificationSettings,
          settingsRes.value
        );
      }

      setAppointments(apptRes.items);
      setDentists(dentistRes.items);
      setTreatments(treatmentRes.items);
      setNotifications(notifRes.items);
      setNotificationSettings(settingsRes.value);

      if (
        apptRes.corrupted ||
        dentistRes.corrupted ||
        treatmentRes.corrupted ||
        notifRes.corrupted ||
        settingsRes.corrupted
      ) {
        setStorageRecoveryNotice(
          "Corrupted browser demo data was detected and safely restored to fictional defaults."
        );
      }
    };

    loadAllFromStorage();
    hydratedRef.current = true;
    setIsStorageReady(true);

    const handleStorageEvent = (e: StorageEvent) => {
      if (
        e.key === DEMO_STORAGE_KEYS.appointments ||
        e.key === DEMO_STORAGE_KEYS.dentists ||
        e.key === DEMO_STORAGE_KEYS.treatments ||
        e.key === DEMO_STORAGE_KEYS.notifications ||
        e.key === DEMO_STORAGE_KEYS.notificationSettings ||
        e.key === null
      ) {
        loadAllFromStorage();
      }
    };

    window.addEventListener("storage", handleStorageEvent);
    return () => window.removeEventListener("storage", handleStorageEvent);
  }, []);

  // Persist updates safely after hydration
  useEffect(() => {
    if (!hydratedRef.current) return;
    safeSaveArrayToStorage(DEMO_STORAGE_KEYS.appointments, appointments);
  }, [appointments]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    safeSaveArrayToStorage(DEMO_STORAGE_KEYS.dentists, dentists);
  }, [dentists]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    safeSaveArrayToStorage(DEMO_STORAGE_KEYS.treatments, treatments);
  }, [treatments]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    safeSaveArrayToStorage(DEMO_STORAGE_KEYS.notifications, notifications);
  }, [notifications]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    safeSaveObjectToStorage(
      DEMO_STORAGE_KEYS.notificationSettings,
      notificationSettings
    );
  }, [notificationSettings]);

  const dismissStorageNotice = useCallback(() => {
    setStorageRecoveryNotice(null);
  }, []);

  const dismissSimulatedPreview = useCallback(() => {
    setLastSimulatedPreview(null);
  }, []);

  const addDemoAppointment = useCallback((input: NewDemoAppointmentInput) => {
    setAppointments((prev) => {
      if (prev.some((a) => a.id === input.id)) return prev;
      const newRecord: AdminAppointment = {
        ...input,
        status: "Pending",
        source: "Website Demo Booking",
        createdAtLabel: formatIstDateTime(new Date()),
      };
      const updated = [newRecord, ...prev];
      safeSaveArrayToStorage(DEMO_STORAGE_KEYS.appointments, updated);
      return updated;
    });
  }, []);

  const updateAppointmentStatus = useCallback(
    (id: string, status: AdminAppointmentStatus) => {
      const target = appointments.find((a) => a.id === id);
      if (!target || target.status === status) return;

      const updatedAppt: AdminAppointment = { ...target, status };
      setAppointments((prev) => {
        const next = prev.map((item) => (item.id === id ? updatedAppt : item));
        if (hydratedRef.current) {
          safeSaveArrayToStorage(DEMO_STORAGE_KEYS.appointments, next);
        }
        return next;
      });

      const now = new Date();
      const createdAtLabel = formatIstDateTime(now);
      const maskedPhone = maskPhoneNumber(target.phone);

      setNotifications((prev) => {
        let nextLogs = [...prev];
        const existingIds = () => nextLogs.map((n) => n.id);

        if (status === "Confirmed") {
          // 1. Simulated WhatsApp confirmation if enabled (prevent duplicate confirmation for same event)
          if (notificationSettings.whatsappConfirmationEnabled) {
            const confirmEntry: DemoNotificationRecord = {
              id: generateDemoNotificationId(existingIds()),
              bookingRef: target.id,
              patientName: target.patientName,
              recipientMasked: maskedPhone,
              type: "Appointment Confirmation",
              scheduledAtIso: now.toISOString(),
              scheduledLabel: createdAtLabel,
              status: "Completed (Simulated)",
              messagePreview: buildSimulatedConfirmationMessage(updatedAppt),
              createdAtLabel,
            };
            nextLogs = [confirmEntry, ...nextLogs];
            setLastSimulatedPreview(confirmEntry);
          }

          // 2. Deduplicated IST Reminder entry
          if (notificationSettings.reminderEnabled) {
            const lead = notificationSettings.reminderLeadMinutes;
            const calc = calculateDemoReminderSchedule(
              target.dateIso,
              target.timeSlot,
              lead,
              "Confirmed",
              now
            );
            const reminderMessage = buildSimulatedReminderMessage(
              updatedAppt,
              lead
            );
            const existingReminderIdx = nextLogs.findIndex(
              (n) =>
                n.bookingRef === target.id && n.type === "Appointment Reminder"
            );
            if (existingReminderIdx >= 0) {
              nextLogs[existingReminderIdx] = {
                ...nextLogs[existingReminderIdx],
                scheduledAtIso: calc.scheduledAtIso,
                scheduledLabel: calc.scheduledLabel,
                remainingLabel: calc.remainingLabel,
                status: calc.status,
                reminderLeadMinutes: lead,
                messagePreview: reminderMessage,
              };
            } else {
              const reminderEntry: DemoNotificationRecord = {
                id: generateDemoNotificationId(existingIds()),
                bookingRef: target.id,
                patientName: target.patientName,
                recipientMasked: maskedPhone,
                type: "Appointment Reminder",
                scheduledAtIso: calc.scheduledAtIso,
                scheduledLabel: calc.scheduledLabel,
                remainingLabel: calc.remainingLabel,
                status: calc.status,
                reminderLeadMinutes: lead,
                messagePreview: reminderMessage,
                createdAtLabel,
              };
              nextLogs = [reminderEntry, ...nextLogs];
            }
          }
        } else if (status === "Cancelled" || status === "Rejected") {
          // Cancel any active scheduled/due reminder for this booking
          nextLogs = nextLogs.map((n) =>
            n.bookingRef === target.id &&
            n.type === "Appointment Reminder" &&
            (n.status === "Scheduled (Demo)" || n.status === "Due (Demo)")
              ? {
                  ...n,
                  status: "Cancelled",
                  remainingLabel: "Cancelled (appointment inactive)",
                }
              : n
          );
          if (status === "Cancelled") {
            const cancelEntry: DemoNotificationRecord = {
              id: generateDemoNotificationId(existingIds()),
              bookingRef: target.id,
              patientName: target.patientName,
              recipientMasked: maskedPhone,
              type: "Cancellation Notification",
              scheduledAtIso: now.toISOString(),
              scheduledLabel: createdAtLabel,
              status: "Completed (Simulated)",
              messagePreview: buildSimulatedCancellationMessage(updatedAppt),
              createdAtLabel,
            };
            nextLogs = [cancelEntry, ...nextLogs];
          }
        } else if (status === "Completed") {
          nextLogs = nextLogs.map((n) =>
            n.bookingRef === target.id &&
            n.type === "Appointment Reminder" &&
            (n.status === "Scheduled (Demo)" || n.status === "Due (Demo)")
              ? {
                  ...n,
                  status: "Completed (Simulated)",
                  remainingLabel: "Visit completed",
                }
              : n
          );
        }

        if (hydratedRef.current) {
          safeSaveArrayToStorage(DEMO_STORAGE_KEYS.notifications, nextLogs);
        }
        return nextLogs;
      });
    },
    [appointments, notificationSettings]
  );

  const rescheduleAppointment = useCallback(
    (id: string, dateIso: string, timeSlot: string, dentistId?: string) => {
      const target = appointments.find((a) => a.id === id);
      if (!target) return;

      const targetDentist = dentistId
        ? dentists.find((d) => d.id === dentistId)
        : undefined;
      const updatedAppt: AdminAppointment = {
        ...target,
        dateIso,
        timeSlot,
        dentistId:
          dentistId === "any"
            ? "any"
            : targetDentist
            ? targetDentist.id
            : target.dentistId,
        dentistName:
          dentistId === "any"
            ? "Any Available Dentist"
            : targetDentist
            ? targetDentist.name
            : target.dentistName,
        status: "Confirmed",
      };

      setAppointments((prev) => {
        const next = prev.map((item) => (item.id === id ? updatedAppt : item));
        if (hydratedRef.current) {
          safeSaveArrayToStorage(DEMO_STORAGE_KEYS.appointments, next);
        }
        return next;
      });

      const now = new Date();
      const createdAtLabel = formatIstDateTime(now);
      const maskedPhone = maskPhoneNumber(target.phone);
      const lead = notificationSettings.reminderLeadMinutes;
      const calc = calculateDemoReminderSchedule(
        dateIso,
        timeSlot,
        lead,
        "Confirmed",
        now
      );

      setNotifications((prev) => {
        let nextLogs = [...prev];
        const existingIds = () => nextLogs.map((n) => n.id);

        // Update existing reminder in place (prevents duplicate reminder entries)
        const existingReminderIdx = nextLogs.findIndex(
          (n) => n.bookingRef === id && n.type === "Appointment Reminder"
        );
        const reminderMessage = buildSimulatedReminderMessage(updatedAppt, lead);

        if (existingReminderIdx >= 0) {
          nextLogs[existingReminderIdx] = {
            ...nextLogs[existingReminderIdx],
            scheduledAtIso: calc.scheduledAtIso,
            scheduledLabel: calc.scheduledLabel,
            remainingLabel: calc.remainingLabel,
            status: calc.status,
            reminderLeadMinutes: lead,
            messagePreview: reminderMessage,
          };
        } else if (notificationSettings.reminderEnabled) {
          const newReminder: DemoNotificationRecord = {
            id: generateDemoNotificationId(existingIds()),
            bookingRef: id,
            patientName: updatedAppt.patientName,
            recipientMasked: maskedPhone,
            type: "Appointment Reminder",
            scheduledAtIso: calc.scheduledAtIso,
            scheduledLabel: calc.scheduledLabel,
            remainingLabel: calc.remainingLabel,
            status: calc.status,
            reminderLeadMinutes: lead,
            messagePreview: reminderMessage,
            createdAtLabel,
          };
          nextLogs = [newReminder, ...nextLogs];
        }

        // Log Reschedule Notification
        const rescheduleEntry: DemoNotificationRecord = {
          id: generateDemoNotificationId(existingIds()),
          bookingRef: id,
          patientName: updatedAppt.patientName,
          recipientMasked: maskedPhone,
          type: "Reschedule Notification",
          scheduledAtIso: now.toISOString(),
          scheduledLabel: createdAtLabel,
          status: "Completed (Simulated)",
          messagePreview: buildSimulatedRescheduleMessage(updatedAppt),
          createdAtLabel,
        };
        nextLogs = [rescheduleEntry, ...nextLogs];
        setLastSimulatedPreview(rescheduleEntry);

        if (hydratedRef.current) {
          safeSaveArrayToStorage(DEMO_STORAGE_KEYS.notifications, nextLogs);
        }
        return nextLogs;
      });
    },
    [appointments, dentists, notificationSettings]
  );

  const updateNotificationSettings = useCallback(
    (updates: Partial<DemoNotificationSettings>) => {
      setNotificationSettings((prev) => {
        const next = { ...prev, ...updates };
        if (hydratedRef.current) {
          safeSaveObjectToStorage(DEMO_STORAGE_KEYS.notificationSettings, next);
        }

        // If reminder lead timing (60m <-> 30m) changed, recalculate active scheduled reminders cleanly
        if (
          updates.reminderLeadMinutes &&
          updates.reminderLeadMinutes !== prev.reminderLeadMinutes
        ) {
          const newLead = updates.reminderLeadMinutes;
          const now = new Date();
          setNotifications((prevLogs) =>
            prevLogs.map((log) => {
              if (
                log.type !== "Appointment Reminder" ||
                log.status === "Cancelled" ||
                log.status === "Failed (Simulated)"
              ) {
                return log;
              }
              const linkedAppt = appointments.find(
                (a) => a.id === log.bookingRef
              );
              if (!linkedAppt) return log;
              const calc = calculateDemoReminderSchedule(
                linkedAppt.dateIso,
                linkedAppt.timeSlot,
                newLead,
                linkedAppt.status,
                now
              );
              return {
                ...log,
                scheduledAtIso: calc.scheduledAtIso,
                scheduledLabel: calc.scheduledLabel,
                remainingLabel: calc.remainingLabel,
                status: calc.status,
                reminderLeadMinutes: newLead,
                messagePreview: buildSimulatedReminderMessage(
                  linkedAppt,
                  newLead
                ),
              };
            })
          );
        }

        return next;
      });
    },
    [appointments]
  );

  const addDentist = useCallback((dentist: Omit<AdminDentist, "id">) => {
    const id = `dentist-demo-${Date.now()}`;
    setDentists((prev) => [...prev, { id, ...dentist }]);
  }, []);

  const updateDentist = useCallback(
    (id: string, updates: Partial<Omit<AdminDentist, "id">>) => {
      setDentists((prev) =>
        prev.map((d) => (d.id === id ? { ...d, ...updates } : d))
      );
      if (updates.name) {
        setAppointments((prev) =>
          prev.map((a) =>
            a.dentistId === id ? { ...a, dentistName: updates.name! } : a
          )
        );
      }
    },
    []
  );

  const toggleTreatmentActive = useCallback((id: string) => {
    setTreatments((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, activeInDemo: !t.activeInDemo } : t
      )
    );
  }, []);

  const clearDemoData = useCallback(() => {
    setAppointments([]);
    setNotifications([]);
    setLastSimulatedPreview(null);
    safeSaveArrayToStorage(DEMO_STORAGE_KEYS.appointments, []);
    safeSaveArrayToStorage(DEMO_STORAGE_KEYS.notifications, []);
    setStorageRecoveryNotice(null);
  }, []);

  const resetDemoData = useCallback(() => {
    const freshAppointments = createInitialMockAppointments(new Date());
    const freshDentists = createInitialAdminDentists();
    const freshTreatments = createInitialAdminTreatments();
    const freshNotifications = createInitialNotificationLogs(new Date());
    const freshSettings = { ...DEFAULT_NOTIFICATION_SETTINGS };

    setAppointments(freshAppointments);
    setDentists(freshDentists);
    setTreatments(freshTreatments);
    setNotifications(freshNotifications);
    setNotificationSettings(freshSettings);
    setLastSimulatedPreview(null);

    safeSaveArrayToStorage(DEMO_STORAGE_KEYS.appointments, freshAppointments);
    safeSaveArrayToStorage(DEMO_STORAGE_KEYS.dentists, freshDentists);
    safeSaveArrayToStorage(DEMO_STORAGE_KEYS.treatments, freshTreatments);
    safeSaveArrayToStorage(DEMO_STORAGE_KEYS.notifications, freshNotifications);
    safeSaveObjectToStorage(
      DEMO_STORAGE_KEYS.notificationSettings,
      freshSettings
    );
    setStorageRecoveryNotice(null);
  }, []);

  const value = useMemo<DemoClinicContextValue>(
    () => ({
      appointments,
      dentists,
      treatments,
      notifications,
      notificationSettings,
      lastSimulatedPreview,
      dismissSimulatedPreview,
      todayIso,
      isStorageReady,
      storageRecoveryNotice,
      dismissStorageNotice,
      isBookingModalOpen,
      preferredDentistPreset,
      preferredTreatmentPreset,
      openBookingModal,
      closeBookingModal,
      addDemoAppointment,
      updateAppointmentStatus,
      rescheduleAppointment,
      addDentist,
      updateDentist,
      toggleTreatmentActive,
      updateNotificationSettings,
      clearDemoData,
      resetDemoData,
    }),
    [
      appointments,
      dentists,
      treatments,
      notifications,
      notificationSettings,
      lastSimulatedPreview,
      dismissSimulatedPreview,
      todayIso,
      isStorageReady,
      storageRecoveryNotice,
      dismissStorageNotice,
      isBookingModalOpen,
      preferredDentistPreset,
      preferredTreatmentPreset,
      openBookingModal,
      closeBookingModal,
      addDemoAppointment,
      updateAppointmentStatus,
      rescheduleAppointment,
      addDentist,
      updateDentist,
      toggleTreatmentActive,
      updateNotificationSettings,
      clearDemoData,
      resetDemoData,
    ]
  );

  return (
    <DemoClinicContext.Provider value={value}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </DemoClinicContext.Provider>
  );
}

export function useDemoClinic(): DemoClinicContextValue {
  const ctx = useContext(DemoClinicContext);
  if (!ctx) {
    throw new Error("useDemoClinic must be used within a DemoClinicProvider");
  }
  return ctx;
}
