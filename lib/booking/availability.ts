import type { AvailabilitySettings, Booking, DayStatus, Slot } from "./types";

/** Lagos is UTC+1 all year (no daylight saving). */
const LAGOS_OFFSET_MINUTES = 60;

export const DATE_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export const DEFAULT_SETTINGS: AvailabilitySettings = {
  weeklyHours: [
    { open: false, start: "12:00", end: "17:00" }, // Sun
    { open: true, start: "09:00", end: "19:00" }, // Mon
    { open: true, start: "09:00", end: "19:00" }, // Tue
    { open: true, start: "09:00", end: "19:00" }, // Wed
    { open: true, start: "09:00", end: "19:00" }, // Thu
    { open: true, start: "09:00", end: "19:00" }, // Fri
    { open: true, start: "09:00", end: "19:00" }, // Sat
  ],
  slotInterval: 60,
  bufferMinutes: 0,
  leadTimeMinutes: 120,
  maxAdvanceDays: 60,
  blockedDates: [],
  blockedSlots: [],
  dateOverrides: [],
};

export function toMinutes(time: string) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function fromMinutes(total: number) {
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export function isValidDate(date: string) {
  if (!DATE_RE.test(date)) return false;
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function dayOfWeek(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function addDays(date: string, days: number) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Current date and minute-of-day in Abuja, regardless of server timezone. */
export function lagosNow(nowMs = Date.now()) {
  const t = new Date(nowMs + LAGOS_OFFSET_MINUTES * 60_000);
  return {
    date: t.toISOString().slice(0, 10),
    minutes: t.getUTCHours() * 60 + t.getUTCMinutes(),
  };
}

export function daysInMonth(month: string) {
  const [y, m] = month.split("-").map(Number);
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);
}

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number) {
  return aStart < bEnd && bStart < aEnd;
}

type Ctx = {
  settings: AvailabilitySettings;
  bookings: Booking[];
  now?: { date: string; minutes: number };
  /** Ignore a booking (e.g. when re-checking an existing one) */
  excludeBookingId?: string;
};

/** Effective opening hours for a specific date, factoring in blocks and date overrides. */
export function hoursForDate(date: string, settings: AvailabilitySettings) {
  if (settings.blockedDates.includes(date)) return { open: false, start: "09:00", end: "19:00" };
  const override = settings.dateOverrides?.find((o) => o.date === date);
  if (override) return { open: override.open, start: override.start, end: override.end };
  return settings.weeklyHours[dayOfWeek(date)] ?? { open: false, start: "09:00", end: "19:00" };
}

/** Is the date itself bookable at all (open, not blocked, within the booking window)? */
export function dateState(date: string, ctx: Ctx): "open" | "closed" | "unavailable" {
  const now = ctx.now ?? lagosNow();
  if (!isValidDate(date)) return "unavailable";
  if (date < now.date) return "unavailable";
  if (date > addDays(now.date, ctx.settings.maxAdvanceDays)) return "unavailable";
  if (ctx.settings.blockedDates.includes(date)) return "closed";
  const hours = hoursForDate(date, ctx.settings);
  if (!hours?.open) return "closed";
  return "open";
}

export function getSlots(date: string, durationMinutes: number, ctx: Ctx): Slot[] {
  if (dateState(date, ctx) !== "open") return [];
  const { settings } = ctx;
  const now = ctx.now ?? lagosNow();
  const hours = hoursForDate(date, settings);
  const open = toMinutes(hours.start);
  const close = toMinutes(hours.end);
  const interval = Math.max(15, settings.slotInterval);

  const busy = ctx.bookings
    .filter((b) => b.date === date && b.status !== "cancelled" && b.id !== ctx.excludeBookingId)
    .map((b) => {
      const s = toMinutes(b.time);
      return [s, s + b.durationMinutes + settings.bufferMinutes] as const;
    });
  const blocked = settings.blockedSlots
    .filter((s) => s.date === date)
    .map((s) => [toMinutes(s.time), toMinutes(s.time) + interval] as const);

  const slots: Slot[] = [];
  for (let start = open; start + durationMinutes <= close; start += interval) {
    const end = start + durationMinutes;
    const tooSoon = date === now.date && start < now.minutes + settings.leadTimeMinutes;
    const clash =
      busy.some(([s, e]) => overlaps(start, end, s, e)) ||
      blocked.some(([s, e]) => overlaps(start, end, s, e));
    slots.push({ time: fromMinutes(start), available: !tooSoon && !clash });
  }
  return slots;
}

export function getDayStatus(date: string, durationMinutes: number, ctx: Ctx): DayStatus {
  const state = dateState(date, ctx);
  if (state !== "open") return state;
  const slots = getSlots(date, durationMinutes, ctx);
  return slots.some((s) => s.available) ? "available" : "full";
}

export function isSlotAvailable(date: string, time: string, durationMinutes: number, ctx: Ctx) {
  return getSlots(date, durationMinutes, ctx).some((s) => s.time === time && s.available);
}
