"use strict";
/**
 * Asia/Kolkata (IST, UTC+05:30) date and scheduling utilities.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.CLINIC_TIMEZONE = void 0;
exports.getTodayIstDateIso = getTodayIstDateIso;
exports.getCurrentIstMinutes = getCurrentIstMinutes;
exports.addDaysToIstDateIso = addDaysToIstDateIso;
exports.getIstDayOfWeek = getIstDayOfWeek;
exports.normalizeTimeToHHMMSS = normalizeTimeToHHMMSS;
exports.formatTime24To12Ist = formatTime24To12Ist;
exports.toIstDate = toIstDate;
exports.subtractMinutesFromIstDateTime = subtractMinutesFromIstDateTime;
exports.formatIstTimestampLabel = formatIstTimestampLabel;
exports.getIstClinicOpenStatus = getIstClinicOpenStatus;
exports.CLINIC_TIMEZONE = "Asia/Kolkata";
function getTodayIstDateIso(now = new Date()) {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: exports.CLINIC_TIMEZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(now);
    const y = parts.find((p) => p.type === "year")?.value ?? "2026";
    const m = parts.find((p) => p.type === "month")?.value ?? "01";
    const d = parts.find((p) => p.type === "day")?.value ?? "01";
    return `${y}-${m}-${d}`;
}
function getCurrentIstMinutes(now = new Date()) {
    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: exports.CLINIC_TIMEZONE,
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    }).formatToParts(now);
    const hour = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
    const minute = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
    return hour * 60 + minute;
}
function addDaysToIstDateIso(dateIso, days) {
    const [y, m, d] = dateIso.split("-").map(Number);
    const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, (d || 1) + days, 12, 0, 0));
    return dt.toISOString().slice(0, 10);
}
function getIstDayOfWeek(dateIso) {
    const [y, m, d] = dateIso.split("-").map(Number);
    // 12:00 UTC corresponds safely to 17:30 IST on the exact same calendar date
    const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1, 12, 0, 0));
    return dt.getUTCDay();
}
function normalizeTimeToHHMMSS(rawTime) {
    const trimmed = rawTime.trim();
    const hhmmss = /^([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.exec(trimmed);
    if (hhmmss) {
        return `${hhmmss[1].padStart(2, "0")}:${hhmmss[2]}:${hhmmss[3] ?? "00"}`;
    }
    const twelveHr = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(trimmed);
    if (!twelveHr)
        return null;
    let hr = Number(twelveHr[1]);
    const min = twelveHr[2];
    const period = twelveHr[3].toUpperCase();
    if (period === "PM" && hr !== 12)
        hr += 12;
    if (period === "AM" && hr === 12)
        hr = 0;
    return `${String(hr).padStart(2, "0")}:${min}:00`;
}
function formatTime24To12Ist(timeStr) {
    if (!timeStr)
        return "Pending";
    const norm = normalizeTimeToHHMMSS(timeStr);
    if (!norm)
        return timeStr;
    const [h, m] = norm.split(":").map(Number);
    const period = h >= 12 ? "PM" : "AM";
    const hr12 = h % 12 === 0 ? 12 : h % 12;
    return `${String(hr12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
}
function toIstDate(dateIso, timeHHMMSS) {
    const norm = normalizeTimeToHHMMSS(timeHHMMSS) ?? "10:00:00";
    return new Date(`${dateIso}T${norm}+05:30`);
}
function subtractMinutesFromIstDateTime(dateIso, timeHHMMSS, minutesBefore) {
    const dt = toIstDate(dateIso, timeHHMMSS);
    return new Date(dt.getTime() - minutesBefore * 60_000);
}
function formatIstTimestampLabel(date = new Date()) {
    return new Intl.DateTimeFormat("en-IN", {
        timeZone: exports.CLINIC_TIMEZONE,
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
    }).format(date);
}
/**
 * Evaluates current clinic open status in Asia/Kolkata (IST) against
 * standard clinic hours: Mon–Sat 9:30 AM – 8:00 PM IST, Sunday Closed.
 */
function getIstClinicOpenStatus(now = new Date()) {
    const todayIso = getTodayIstDateIso(now);
    const dow = getIstDayOfWeek(todayIso);
    const dayNames = [
        "Sunday",
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
    ];
    const todayLabel = dayNames[dow] ?? "Monday";
    const timeParts = new Intl.DateTimeFormat("en-GB", {
        timeZone: exports.CLINIC_TIMEZONE,
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    }).formatToParts(now);
    const hour = Number(timeParts.find((p) => p.type === "hour")?.value ?? "0");
    const minute = Number(timeParts.find((p) => p.type === "minute")?.value ?? "0");
    const minutesSinceMidnight = hour * 60 + minute;
    if (dow === 0) {
        return {
            isOpen: false,
            statusLabel: "Closed",
            todayLabel,
            todayHours: "Sample Hours: By Appointment / Closed",
            detailText: "Closed on Sundays (IST). Opens Monday 9:30 AM.",
            isSunday: true,
        };
    }
    const openMinutes = 9 * 60 + 30; // 9:30 AM
    const closeMinutes = 20 * 60; // 8:00 PM
    const isOpen = minutesSinceMidnight >= openMinutes && minutesSinceMidnight < closeMinutes;
    return {
        isOpen,
        statusLabel: isOpen ? "Open now" : "Closed",
        todayLabel,
        todayHours: "Sample Hours: 9:30 AM – 8:00 PM",
        detailText: isOpen
            ? "Open today until 8:00 PM IST"
            : minutesSinceMidnight < openMinutes
                ? "Opens today at 9:30 AM IST"
                : "Closed for today · Opens tomorrow 9:30 AM IST",
        isSunday: false,
    };
}
