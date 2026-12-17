"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.timeStringToMinutes = timeStringToMinutes;
exports.minutesToHHMM = minutesToHHMM;
exports.evaluateSlotAvailability = evaluateSlotAvailability;
exports.listSlotsForDentistDate = listSlotsForDentistDate;
exports.isDentistWorkingOnDate = isDentistWorkingOnDate;
exports.findInitialValidBookingSlot = findInitialValidBookingSlot;
const ist_1 = require("@/lib/timezone/ist");
function timeStringToMinutes(raw) {
    if (!raw)
        return null;
    const norm = (0, ist_1.normalizeTimeToHHMMSS)(raw);
    if (!norm)
        return null;
    const h = Number(norm.slice(0, 2));
    const m = Number(norm.slice(3, 5));
    return h * 60 + m;
}
function minutesToHHMM(mins) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}
function evaluateSlotAvailability(params) {
    const { dentist, dentistId, dateIso, timeStr, durationMinutes = 30, excludeAppointmentId, schedules, exceptions, appointments, todayIst = (0, ist_1.getTodayIstDateIso)(), nowIstMinutes = (0, ist_1.getCurrentIstMinutes)(), } = params;
    if (!dentistId || !dentist) {
        return { ok: false, code: "dentist", reason: "Select an active dentist." };
    }
    if (!dentist.is_active) {
        return {
            ok: false,
            code: "dentist",
            reason: `${dentist.full_name} is marked inactive and cannot accept bookings.`,
        };
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) {
        return { ok: false, code: "invalid", reason: "Select a valid date." };
    }
    if (dateIso < todayIst) {
        return {
            ok: false,
            code: "past_date",
            reason: "Past dates cannot be confirmed or booked.",
        };
    }
    const startMins = timeStringToMinutes(timeStr);
    if (startMins === null) {
        return { ok: false, code: "invalid", reason: "Select a valid consultation time (IST)." };
    }
    const endMins = startMins + durationMinutes;
    if (dateIso === todayIst && startMins <= nowIstMinutes) {
        return {
            ok: false,
            code: "past_time",
            reason: "Selected time has already passed today (IST). Choose an upcoming time slot.",
        };
    }
    const holidays = exceptions.filter((ex) => ex.exception_date === dateIso &&
        ex.exception_type === "holiday" &&
        (ex.dentist_id === null || ex.dentist_id === dentistId));
    if (holidays.length > 0) {
        const label = holidays[0]?.reason ? ` (${holidays[0].reason})` : "";
        return {
            ok: false,
            code: "holiday",
            reason: `Selected date is marked as a holiday${label}.`,
        };
    }
    const dow = (0, ist_1.getIstDayOfWeek)(dateIso);
    const sched = schedules.find((s) => s.dentist_id === dentistId && s.day_of_week === dow);
    if (sched) {
        if (!sched.is_working_day) {
            return {
                ok: false,
                code: "off_day",
                reason: `${dentist.full_name} is off on that weekday.`,
            };
        }
        const wStart = timeStringToMinutes(sched.start_time_ist) ?? 9 * 60 + 30;
        const wEnd = timeStringToMinutes(sched.end_time_ist) ?? 20 * 60;
        if (startMins < wStart || endMins > wEnd) {
            return {
                ok: false,
                code: "outside_hours",
                reason: `Outside working hours (${(0, ist_1.formatTime24To12Ist)(sched.start_time_ist)}–${(0, ist_1.formatTime24To12Ist)(sched.end_time_ist)}).`,
            };
        }
    }
    else if (dow === 0) {
        return {
            ok: false,
            code: "off_day",
            reason: "Clinic is closed on Sundays.",
        };
    }
    for (const ex of exceptions) {
        if (ex.exception_date !== dateIso)
            continue;
        if (ex.dentist_id !== null && ex.dentist_id !== dentistId)
            continue;
        if (ex.exception_type === "blocked_slot" && ex.start_time_ist && ex.end_time_ist) {
            const bStart = timeStringToMinutes(ex.start_time_ist);
            const bEnd = timeStringToMinutes(ex.end_time_ist);
            if (bStart !== null && bEnd !== null && startMins < bEnd && endMins > bStart) {
                return {
                    ok: false,
                    code: "blocked",
                    reason: `Overlaps a blocked slot (${(0, ist_1.formatTime24To12Ist)(ex.start_time_ist)}–${(0, ist_1.formatTime24To12Ist)(ex.end_time_ist)})${ex.reason ? `: ${ex.reason}` : ""}.`,
                };
            }
        }
    }
    for (const appt of appointments) {
        if (appt.id === excludeAppointmentId)
            continue;
        if (appt.status !== "CONFIRMED")
            continue;
        if (appt.assigned_dentist_id !== dentistId)
            continue;
        if (appt.confirmed_date !== dateIso || !appt.confirmed_time_ist)
            continue;
        const eStart = timeStringToMinutes(appt.confirmed_time_ist);
        if (eStart === null)
            continue;
        const eEnd = eStart + (appt.duration_minutes || 30);
        if (startMins < eEnd && endMins > eStart) {
            return {
                ok: false,
                code: "conflict",
                reason: `Double booking conflict with ${appt.booking_ref} at ${(0, ist_1.formatTime24To12Ist)(appt.confirmed_time_ist)}.`,
            };
        }
    }
    return { ok: true, startMinutes: startMins };
}
function listSlotsForDentistDate(params) {
    const { dentists, dentistId, dateIso, durationMinutes = 30, excludeAppointmentId, schedules, exceptions, appointments, todayIst = (0, ist_1.getTodayIstDateIso)(), nowIstMinutes = (0, ist_1.getCurrentIstMinutes)(), } = params;
    const dentist = dentists.find((d) => d.id === dentistId);
    const dow = /^\d{4}-\d{2}-\d{2}$/.test(dateIso) ? (0, ist_1.getIstDayOfWeek)(dateIso) : -1;
    const sched = schedules.find((s) => s.dentist_id === dentistId && s.day_of_week === dow);
    const wStart = sched ? timeStringToMinutes(sched.start_time_ist) ?? 570 : 570; // 09:30
    const wEnd = sched ? timeStringToMinutes(sched.end_time_ist) ?? 1200 : 1200; // 20:00
    const step = dentist?.default_slot_minutes && dentist.default_slot_minutes >= 15
        ? dentist.default_slot_minutes
        : 30;
    const slots = [];
    for (let mins = wStart; mins + durationMinutes <= wEnd; mins += step) {
        const timeHHMM = minutesToHHMM(mins);
        const check = evaluateSlotAvailability({
            dentist,
            dentistId,
            dateIso,
            timeStr: timeHHMM,
            durationMinutes,
            excludeAppointmentId,
            schedules,
            exceptions,
            appointments,
            todayIst,
            nowIstMinutes,
        });
        slots.push({
            timeHHMM,
            label: (0, ist_1.formatTime24To12Ist)(timeHHMM),
            available: check.ok,
            reason: check.ok ? undefined : check.reason,
        });
    }
    return slots;
}
function isDentistWorkingOnDate(params) {
    const { dentist, dateIso, schedules, exceptions, todayIst = (0, ist_1.getTodayIstDateIso)(), } = params;
    if (!dentist || !dentist.is_active) {
        return { available: false, reason: "Dentist inactive" };
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso) || dateIso < todayIst) {
        return { available: false, reason: "Past date" };
    }
    const holiday = exceptions.find((ex) => ex.exception_date === dateIso &&
        ex.exception_type === "holiday" &&
        (ex.dentist_id === null || ex.dentist_id === dentist.id));
    if (holiday) {
        return {
            available: false,
            reason: holiday.reason ? `Holiday: ${holiday.reason}` : "Clinic/dentist holiday",
        };
    }
    const dow = (0, ist_1.getIstDayOfWeek)(dateIso);
    const sched = schedules.find((s) => s.dentist_id === dentist.id && s.day_of_week === dow);
    if (sched && !sched.is_working_day) {
        return { available: false, reason: "Off day" };
    }
    if (!sched && dow === 0) {
        return { available: false, reason: "Sunday closed" };
    }
    return { available: true };
}
/**
 * Picks a guaranteed-valid initial dentist, date, and open time slot so UI forms
 * never pre-fill past dates, past times, off-days, holidays, blocked slots,
 * conflicts, or inactive dentists.
 */
function findInitialValidBookingSlot(params) {
    const { dentists, preferredDentistId, preferredDateIso, preferredTimeStr, excludeAppointmentId, schedules, exceptions, appointments, todayIst = (0, ist_1.getTodayIstDateIso)(), nowIstMinutes = (0, ist_1.getCurrentIstMinutes)(), } = params;
    const activeDentists = dentists.filter((d) => d.is_active);
    const orderedDentists = [
        ...activeDentists.filter((d) => d.id === preferredDentistId),
        ...activeDentists.filter((d) => d.id !== preferredDentistId),
    ];
    const fallbackDentistId = orderedDentists[0]?.id || "";
    const startDate = preferredDateIso && /^\d{4}-\d{2}-\d{2}$/.test(preferredDateIso) && preferredDateIso >= todayIst
        ? preferredDateIso
        : todayIst;
    // Check preferred dentist first starting at preferred date, then any active dentist across upcoming 21 days
    for (let offset = 0; offset < 21; offset++) {
        const candidateDate = (0, ist_1.addDaysToIstDateIso)(startDate, offset);
        for (const dentist of orderedDentists) {
            if (offset === 0 && preferredTimeStr) {
                const prefNorm = (0, ist_1.normalizeTimeToHHMMSS)(preferredTimeStr)?.slice(0, 5);
                if (prefNorm) {
                    const direct = evaluateSlotAvailability({
                        dentist,
                        dentistId: dentist.id,
                        dateIso: candidateDate,
                        timeStr: prefNorm,
                        excludeAppointmentId,
                        schedules,
                        exceptions,
                        appointments,
                        todayIst,
                        nowIstMinutes,
                    });
                    if (direct.ok) {
                        return {
                            dentistId: dentist.id,
                            dateIso: candidateDate,
                            timeHHMM: prefNorm,
                        };
                    }
                }
            }
            const slots = listSlotsForDentistDate({
                dentists: activeDentists,
                dentistId: dentist.id,
                dateIso: candidateDate,
                excludeAppointmentId,
                schedules,
                exceptions,
                appointments,
                todayIst,
                nowIstMinutes,
            });
            const firstOpen = slots.find((s) => s.available);
            if (firstOpen) {
                return {
                    dentistId: dentist.id,
                    dateIso: candidateDate,
                    timeHHMM: firstOpen.timeHHMM,
                };
            }
        }
    }
    return {
        dentistId: fallbackDentistId,
        dateIso: "",
        timeHHMM: "",
    };
}
