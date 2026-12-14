import { randomBytes } from "node:crypto";
import type { Enquiry, EnquiryInput, EnquiryStatus } from "@/lib/academy";
import { prisma } from "@/lib/db";
import { Prisma, type Booking as BookingRow, type Enquiry as EnquiryRow } from "@/lib/generated/prisma/client";
import { DEFAULT_SETTINGS, isSlotAvailable } from "./availability";
import type { AvailabilitySettings, Booking, BookingStatus, DayHours } from "./types";

/**
 * Data access for bookings, availability settings and academy enquiries (Prisma).
 *
 * Double-booking protection: every write that could claim a slot runs inside
 * `withLock` (serialises requests in this server process) AND a database
 * transaction that re-checks availability before inserting.
 */

const g = globalThis as unknown as { __joeEditLock?: Promise<unknown> };
export function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const prev = g.__joeEditLock ?? Promise.resolve();
  const next = prev.then(fn, fn);
  g.__joeEditLock = next.catch(() => undefined);
  return next;
}

type Tx = Omit<typeof prisma, "$connect" | "$disconnect" | "$on" | "$transaction" | "$extends">;

/** Runs a transaction with PostgreSQL Serializable isolation (retrying on P2034 conflicts). */
export function runSerializable<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  return withLock(async () => {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await prisma.$transaction(fn, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
      } catch (err) {
        const code = (err as { code?: string })?.code;
        if (code === "P2034" && attempt < 2) continue;
        throw err;
      }
    }
    throw new Error("Transaction retry exhausted");
  });
}

// ——— Mappers ———

function toBooking(r: BookingRow): Booking {
  return {
    ...r,
    location: r.location as Booking["location"],
    status: r.status as BookingStatus,
    address: r.address ?? undefined,
    notes: r.notes ?? undefined,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

function toEnquiry(r: EnquiryRow): Enquiry {
  return {
    ...r,
    status: r.status as EnquiryStatus,
    message: r.message ?? undefined,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

// ——— Settings ———

async function loadSettings(db: Tx): Promise<AvailabilitySettings> {
  const [row, dates, slots, overrides] = await Promise.all([
    db.settings.findUnique({ where: { id: 1 } }),
    db.blockedDate.findMany({ orderBy: { date: "asc" } }),
    db.blockedSlot.findMany({ orderBy: [{ date: "asc" }, { time: "asc" }] }),
    db.dateOverride.findMany({ orderBy: { date: "asc" } }),
  ]);
  return {
    weeklyHours: (row?.weeklyHours as DayHours[] | undefined) ?? DEFAULT_SETTINGS.weeklyHours,
    slotInterval: row?.slotInterval ?? DEFAULT_SETTINGS.slotInterval,
    bufferMinutes: row?.bufferMinutes ?? DEFAULT_SETTINGS.bufferMinutes,
    leadTimeMinutes: row?.leadTimeMinutes ?? DEFAULT_SETTINGS.leadTimeMinutes,
    maxAdvanceDays: row?.maxAdvanceDays ?? DEFAULT_SETTINGS.maxAdvanceDays,
    blockedDates: dates.map((d) => d.date),
    blockedSlots: slots.map((s) => ({ date: s.date, time: s.time })),
    dateOverrides: overrides.map((o) => ({ date: o.date, open: o.open, start: o.start, end: o.end })),
  };
}

export function getSettings() {
  return loadSettings(prisma);
}

export function saveSettings(s: AvailabilitySettings) {
  return withLock(() =>
    prisma.$transaction(async (tx) => {
      const values = {
        weeklyHours: s.weeklyHours,
        slotInterval: s.slotInterval,
        bufferMinutes: s.bufferMinutes,
        leadTimeMinutes: s.leadTimeMinutes,
        maxAdvanceDays: s.maxAdvanceDays,
      };
      await tx.settings.upsert({ where: { id: 1 }, create: { id: 1, ...values }, update: values });
      await tx.blockedDate.deleteMany();
      await tx.blockedSlot.deleteMany();
      await tx.dateOverride.deleteMany();
      if (s.blockedDates.length) await tx.blockedDate.createMany({ data: s.blockedDates.map((date) => ({ date })) });
      if (s.blockedSlots.length) await tx.blockedSlot.createMany({ data: s.blockedSlots });
      if (s.dateOverrides?.length) await tx.dateOverride.createMany({ data: s.dateOverrides });
      return loadSettings(tx);
    }),
  );
}

// ——— Bookings ———

export async function listBookings() {
  const rows = await prisma.booking.findMany({ orderBy: [{ date: "asc" }, { time: "asc" }] });
  return rows.map(toBooking);
}

/** Non-cancelled bookings between two dates (inclusive) — used for availability. */
export async function activeBookingsBetween(from: string, to: string) {
  const rows = await prisma.booking.findMany({
    where: { date: { gte: from, lte: to }, status: { not: "cancelled" } },
  });
  return rows.map(toBooking);
}

const REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function makeReference() {
  return "JE-" + Array.from(randomBytes(6), (b) => REF_ALPHABET[b % REF_ALPHABET.length]).join("");
}

export type NewBooking = Omit<Booking, "id" | "reference" | "status" | "createdAt" | "updatedAt">;

/** Creates the booking only if the slot is still free. Returns null if it was taken. */
export function createBooking(data: NewBooking): Promise<Booking | null> {
  return runSerializable(async (tx) => {
    const settings = await loadSettings(tx);
    const sameDay = await tx.booking.findMany({ where: { date: data.date, status: { not: "cancelled" } } });
    if (!isSlotAvailable(data.date, data.time, data.durationMinutes, { settings, bookings: sameDay.map(toBooking) })) {
      return null;
    }
    let reference = makeReference();
    while (await tx.booking.findUnique({ where: { reference } })) reference = makeReference();
    const row = await tx.booking.create({ data: { ...data, reference, status: "confirmed" } });
    return toBooking(row);
  });
}

export type StatusResult = { ok: true; booking: Booking } | { ok: false; reason: "NOT_FOUND" | "SLOT_TAKEN" };

export function setBookingStatus(id: string, status: BookingStatus): Promise<StatusResult> {
  return runSerializable(async (tx): Promise<StatusResult> => {
    const existing = await tx.booking.findUnique({ where: { id } });
    if (!existing) return { ok: false, reason: "NOT_FOUND" };
    // Restoring a cancelled booking must not create a double booking.
    if (existing.status === "cancelled" && status !== "cancelled") {
      const settings = await loadSettings(tx);
      const sameDay = await tx.booking.findMany({ where: { date: existing.date, status: { not: "cancelled" }, id: { not: id } } });
      const free = isSlotAvailable(existing.date, existing.time, existing.durationMinutes, {
        settings: { ...settings, leadTimeMinutes: 0 },
        bookings: sameDay.map(toBooking),
      });
      if (!free) return { ok: false, reason: "SLOT_TAKEN" };
    }
    const row = await tx.booking.update({ where: { id }, data: { status } });
    return { ok: true, booking: toBooking(row) };
  });
}

export async function deleteBooking(id: string) {
  const { count } = await prisma.booking.deleteMany({ where: { id } });
  return count > 0;
}

// ——— Academy enquiries ———

export async function createEnquiry(data: EnquiryInput) {
  return toEnquiry(await prisma.enquiry.create({ data }));
}

export async function listEnquiries() {
  return (await prisma.enquiry.findMany({ orderBy: { createdAt: "desc" } })).map(toEnquiry);
}

export async function setEnquiryStatus(id: string, status: EnquiryStatus) {
  const { count } = await prisma.enquiry.updateMany({ where: { id }, data: { status } });
  if (!count) return null;
  return toEnquiry((await prisma.enquiry.findUnique({ where: { id } }))!);
}

export async function deleteEnquiry(id: string) {
  const { count } = await prisma.enquiry.deleteMany({ where: { id } });
  return count > 0;
}
