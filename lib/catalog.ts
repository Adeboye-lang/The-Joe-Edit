import {
  DEFAULT_CLASSES,
  type AcademyClass,
  type ClassBookingInput,
  type ClassEnrolment,
  type ClassSession,
  type EnrolmentStatus,
} from "@/lib/academy";
import { makeReference, runSerializable, withLock } from "@/lib/booking/store";
import { prisma } from "@/lib/db";
import type {
  AcademyClass as ClassRow,
  ClassEnrolment as EnrolmentRow,
  ClassSession as SessionRow,
  Service as ServiceRow,
} from "@/lib/generated/prisma/client";
import { DEFAULT_SERVICES, type Service, type ServiceLocation } from "@/lib/services";

/**
 * Services and Nail Academy data (Prisma). Everything here is edited from the
 * owner dashboard and read by the public pages on every request.
 */

// ——— First run: load the starting menu and classes ———

const SEED_KEY = "catalog-seeded-v1";
const g = globalThis as unknown as { __joeEditSeeded?: boolean };

async function ensureSeeded() {
  if (g.__joeEditSeeded) return;
  await withLock(async () => {
    if (await prisma.appMeta.findUnique({ where: { key: SEED_KEY } })) return;
    await prisma.$transaction(async (tx) => {
      if ((await tx.service.count()) === 0) {
        await tx.service.createMany({
          data: DEFAULT_SERVICES.map((s, i) => ({
            id: s.id,
            name: s.name,
            description: s.description,
            price: s.price,
            priceFrom: Boolean(s.priceFrom),
            durationMinutes: s.durationMinutes,
            location: s.location,
            image: s.image,
            sortOrder: i,
          })),
          skipDuplicates: true,
        });
      }
      if ((await tx.academyClass.count()) === 0) {
        await tx.academyClass.createMany({
          data: DEFAULT_CLASSES.map((c, i) => ({
            id: c.id,
            title: c.title,
            level: c.level,
            description: c.text,
            image: c.image,
            format: c.format,
            duration: c.duration,
            fee: c.fee,
            sortOrder: i,
          })),
          skipDuplicates: true,
        });
      }
      await tx.appMeta.upsert({
        where: { key: SEED_KEY },
        create: { key: SEED_KEY, value: new Date().toISOString() },
        update: {},
      });
    });
  });
  g.__joeEditSeeded = true;
}

// ——— Services ———

function toService(r: ServiceRow): Service {
  return {
    id: r.id,
    name: r.name,
    description: r.description,
    price: r.price,
    priceFrom: r.priceFrom,
    durationMinutes: r.durationMinutes,
    location: r.location as ServiceLocation,
    image: r.image,
    active: r.active,
  };
}

/** Services in menu order. Public pages pass activeOnly. */
export async function listServices({ activeOnly = false } = {}) {
  await ensureSeeded();
  const rows = await prisma.service.findMany({
    where: activeOnly ? { active: true } : undefined,
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  return rows.map(toService);
}

/** A bookable (active) service. */
export async function getActiveService(id: string) {
  if (!id) return undefined;
  await ensureSeeded();
  const row = await prisma.service.findFirst({ where: { id, active: true } });
  return row ? toService(row) : undefined;
}

export type ServiceInput = Omit<Service, "id" | "featured"> & { active: boolean };

function slugify(text: string) {
  return (
    text
      .toLowerCase()
      .replace(/&/g, "and")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 50) || "service"
  );
}

export async function createService(input: ServiceInput) {
  await ensureSeeded();
  return withLock(async () => {
    const base = slugify(input.name);
    let id = base;
    for (let n = 2; await prisma.service.findUnique({ where: { id } }); n++) id = `${base}-${n}`;
    const last = await prisma.service.aggregate({ _max: { sortOrder: true } });
    const row = await prisma.service.create({
      data: { ...input, priceFrom: Boolean(input.priceFrom), id, sortOrder: (last._max.sortOrder ?? -1) + 1 },
    });
    return toService(row);
  });
}

export async function updateService(id: string, input: ServiceInput) {
  const { count } = await prisma.service.updateMany({ where: { id }, data: { ...input, priceFrom: Boolean(input.priceFrom) } });
  if (!count) return null;
  return toService((await prisma.service.findUnique({ where: { id } }))!);
}

export async function deleteService(id: string) {
  const { count } = await prisma.service.deleteMany({ where: { id } });
  return count > 0;
}

/** Saves a new menu order from a list of ids. */
export async function reorderServices(ids: string[]) {
  await prisma.$transaction(ids.map((id, i) => prisma.service.updateMany({ where: { id }, data: { sortOrder: i } })));
  return listServices();
}

// ——— Academy classes & sessions ———

type ClassWithSessions = ClassRow & { sessions: (SessionRow & { _count: { enrolments: number } })[] };

function toSession(r: SessionRow & { _count: { enrolments: number } }): ClassSession {
  return {
    id: r.id,
    classId: r.classId,
    date: r.date,
    endDate: r.endDate ?? undefined,
    startTime: r.startTime,
    endTime: r.endTime ?? undefined,
    seats: r.seats,
    seatsTaken: r._count.enrolments,
    note: r.note ?? undefined,
  };
}

function toClass(r: ClassWithSessions): AcademyClass {
  return {
    id: r.id,
    title: r.title,
    level: r.level,
    description: r.description,
    image: r.image,
    format: r.format,
    duration: r.duration,
    fee: r.fee,
    active: r.active,
    sortOrder: r.sortOrder,
    sessions: r.sessions.map(toSession),
  };
}

const sessionInclude = {
  sessions: {
    orderBy: [{ date: "asc" as const }, { startTime: "asc" as const }],
    include: { _count: { select: { enrolments: { where: { status: { not: "cancelled" } } } } } },
  },
};

/**
 * Classes with their sessions and seats taken.
 * Public pages pass `activeOnly` and `fromDate` (today) to hide past dates.
 */
export async function listClasses({ activeOnly = false, fromDate }: { activeOnly?: boolean; fromDate?: string } = {}) {
  await ensureSeeded();
  const rows = await prisma.academyClass.findMany({
    where: activeOnly ? { active: true } : undefined,
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: fromDate
      ? { sessions: { ...sessionInclude.sessions, where: { OR: [{ date: { gte: fromDate } }, { endDate: { gte: fromDate } }] } } }
      : sessionInclude,
  });
  return rows.map(toClass);
}

export type ClassInput = Pick<AcademyClass, "title" | "level" | "description" | "image" | "format" | "duration" | "fee" | "active">;

export async function createClass(input: ClassInput) {
  await ensureSeeded();
  const last = await prisma.academyClass.aggregate({ _max: { sortOrder: true } });
  const row = await prisma.academyClass.create({
    data: { ...input, sortOrder: (last._max.sortOrder ?? -1) + 1 },
    include: sessionInclude,
  });
  return toClass(row);
}

export async function updateClass(id: string, input: ClassInput) {
  const { count } = await prisma.academyClass.updateMany({ where: { id }, data: input });
  if (!count) return null;
  return toClass((await prisma.academyClass.findUnique({ where: { id }, include: sessionInclude }))!);
}

export async function deleteClass(id: string) {
  const { count } = await prisma.academyClass.deleteMany({ where: { id } });
  return count > 0;
}

export type SessionInput = Pick<ClassSession, "date" | "endDate" | "startTime" | "endTime" | "seats" | "note">;

export async function addSession(classId: string, input: SessionInput) {
  const exists = await prisma.academyClass.findUnique({ where: { id: classId } });
  if (!exists) return null;
  await prisma.classSession.create({ data: { ...input, classId } });
  return toClass((await prisma.academyClass.findUnique({ where: { id: classId }, include: sessionInclude }))!);
}

export async function updateSession(id: string, input: SessionInput) {
  const s = await prisma.classSession.findUnique({ where: { id } });
  if (!s) return null;
  await prisma.classSession.update({ where: { id }, data: input });
  return toClass((await prisma.academyClass.findUnique({ where: { id: s.classId }, include: sessionInclude }))!);
}

export async function deleteSession(id: string) {
  const s = await prisma.classSession.findUnique({ where: { id } });
  if (!s) return null;
  await prisma.classSession.delete({ where: { id } });
  return toClass((await prisma.academyClass.findUnique({ where: { id: s.classId }, include: sessionInclude }))!);
}

// ——— Seat bookings ———

function toEnrolment(r: EnrolmentRow): ClassEnrolment {
  return {
    id: r.id,
    reference: r.reference,
    sessionId: r.sessionId ?? undefined,
    classTitle: r.classTitle,
    date: r.date,
    endDate: r.endDate ?? undefined,
    startTime: r.startTime,
    fee: r.fee,
    name: r.name,
    phone: r.phone,
    email: r.email,
    experience: r.experience,
    message: r.message ?? undefined,
    status: r.status as EnrolmentStatus,
    createdAt: r.createdAt.toISOString(),
  };
}

export type EnrolResult =
  | { ok: true; enrolment: ClassEnrolment }
  | { ok: false; reason: "NOT_FOUND" | "FULL" | "PAST" };

/** Books a seat if the session exists, is upcoming and still has space. */
export function enrol(input: ClassBookingInput, today: string): Promise<EnrolResult> {
  return runSerializable(async (tx): Promise<EnrolResult> => {
    const session = await tx.classSession.findUnique({ where: { id: input.sessionId }, include: { class: true } });
    if (!session || !session.class.active) return { ok: false, reason: "NOT_FOUND" };
    if (session.date < today) return { ok: false, reason: "PAST" };
    const taken = await tx.classEnrolment.count({ where: { sessionId: session.id, status: { not: "cancelled" } } });
    if (taken >= session.seats) return { ok: false, reason: "FULL" };
    let reference = makeReference().replace("JE-", "JA-");
    while (await tx.classEnrolment.findUnique({ where: { reference } })) reference = makeReference().replace("JE-", "JA-");
    const row = await tx.classEnrolment.create({
      data: {
        reference,
        sessionId: session.id,
        classTitle: session.class.title,
        date: session.date,
        endDate: session.endDate,
        startTime: session.startTime,
        fee: session.class.fee,
        name: input.name,
        phone: input.phone,
        email: input.email,
        experience: input.experience,
        message: input.message,
      },
    });
    return { ok: true, enrolment: toEnrolment(row) };
  });
}

export async function listEnrolments() {
  const rows = await prisma.classEnrolment.findMany({ orderBy: [{ date: "asc" }, { createdAt: "asc" }] });
  return rows.map(toEnrolment);
}

export type EnrolmentStatusResult = { ok: true; enrolment: ClassEnrolment } | { ok: false; reason: "NOT_FOUND" | "FULL" };

export function setEnrolmentStatus(id: string, status: EnrolmentStatus): Promise<EnrolmentStatusResult> {
  return runSerializable(async (tx): Promise<EnrolmentStatusResult> => {
    const existing = await tx.classEnrolment.findUnique({ where: { id }, include: { session: true } });
    if (!existing) return { ok: false, reason: "NOT_FOUND" };
    // Restoring a cancelled seat must not overfill the class.
    if (existing.status === "cancelled" && status !== "cancelled" && existing.session) {
      const taken = await tx.classEnrolment.count({ where: { sessionId: existing.sessionId, status: { not: "cancelled" } } });
      if (taken >= existing.session.seats) return { ok: false, reason: "FULL" };
    }
    return { ok: true, enrolment: toEnrolment(await tx.classEnrolment.update({ where: { id }, data: { status } })) };
  });
}

export async function deleteEnrolment(id: string) {
  const { count } = await prisma.classEnrolment.deleteMany({ where: { id } });
  return count > 0;
}
