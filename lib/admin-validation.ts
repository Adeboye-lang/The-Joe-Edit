import { isValidDate, TIME_RE } from "@/lib/booking/availability";
import type { ClassInput, ServiceInput, SessionInput } from "@/lib/catalog";

type Result<T> = { data: T; error?: undefined } | { data?: undefined; error: string };

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const isImage = (v: string) => /^\/images\/[\w.-]+\.(jpe?g|png|webp|avif)$/i.test(v) || /^https:\/\/\S+$/.test(v);

export function parseService(body: Record<string, unknown>): Result<ServiceInput> {
  const name = str(body.name, 80);
  const description = str(body.description, 400);
  const image = str(body.image, 300);
  const price = Number(body.price);
  const durationMinutes = Number(body.durationMinutes);
  if (name.length < 2) return { error: "Please give the service a name." };
  if (description.length < 5) return { error: "Please add a short description." };
  if (!Number.isInteger(price) || price < 0 || price > 10_000_000) return { error: "Price must be a whole number of Naira." };
  if (!Number.isInteger(durationMinutes) || durationMinutes < 15 || durationMinutes > 600)
    return { error: "Duration must be between 15 and 600 minutes." };
  if (body.location !== "studio" && body.location !== "home") return { error: "Choose studio or home service." };
  if (!isImage(image)) return { error: "Please choose a photo." };
  return {
    data: {
      name,
      description,
      price,
      priceFrom: Boolean(body.priceFrom),
      durationMinutes,
      location: body.location,
      image,
      active: body.active !== false,
    },
  };
}

export function parseClass(body: Record<string, unknown>): Result<ClassInput> {
  const title = str(body.title, 100);
  const description = str(body.description, 600);
  const image = str(body.image, 300);
  const fee = body.fee === null || body.fee === "" || body.fee === undefined ? null : Number(body.fee);
  if (title.length < 2) return { error: "Please give the class a name." };
  if (description.length < 5) return { error: "Please add a short description." };
  if (fee !== null && (!Number.isInteger(fee) || fee < 0 || fee > 50_000_000)) return { error: "Fee must be a whole number of Naira, or empty." };
  if (!isImage(image)) return { error: "Please choose a photo." };
  return {
    data: {
      title,
      level: str(body.level, 40),
      description,
      image,
      format: str(body.format, 40) || "In person",
      duration: str(body.duration, 40),
      fee,
      active: body.active !== false,
    },
  };
}

export function parseSession(body: Record<string, unknown>): Result<SessionInput> {
  const date = str(body.date, 10);
  const endDate = str(body.endDate, 10);
  const startTime = str(body.startTime, 5);
  const endTime = str(body.endTime, 5);
  const seats = Number(body.seats);
  if (!isValidDate(date)) return { error: "Please choose the class date." };
  if (endDate && (!isValidDate(endDate) || endDate < date)) return { error: "The last day must be on or after the start date." };
  if (!TIME_RE.test(startTime)) return { error: "Please choose a start time." };
  if (endTime && (!TIME_RE.test(endTime) || (!endDate || endDate === date) && endTime <= startTime))
    return { error: "The end time must be after the start time." };
  if (!Number.isInteger(seats) || seats < 1 || seats > 500) return { error: "Seats must be between 1 and 500." };
  return {
    data: {
      date,
      endDate: endDate && endDate !== date ? endDate : undefined,
      startTime,
      endTime: endTime || undefined,
      seats,
      note: str(body.note, 140) || undefined,
    },
  };
}
