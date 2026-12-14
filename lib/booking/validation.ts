import type { Service } from "@/lib/services";
import { isValidDate, TIME_RE } from "./availability";

export type BookingInput = {
  serviceId: string;
  date: string;
  time: string;
  name: string;
  phone: string;
  email: string;
  address?: string;
  notes?: string;
};

export type FieldErrors = Partial<Record<keyof BookingInput, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalisePhone(phone: string) {
  return phone.replace(/[\s\-().]/g, "");
}

export function isValidPhone(phone: string) {
  return /^\+?\d{10,15}$/.test(normalisePhone(phone));
}

/**
 * Shared by the booking form (client) and the API (server).
 * `service` is the bookable service matching input.serviceId (undefined if none).
 */
export function validateBooking(input: Partial<Record<keyof BookingInput, unknown>>, service: Service | undefined): {
  errors: FieldErrors;
  data?: BookingInput & { service: Service };
} {
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const data = {
    serviceId: str(input.serviceId),
    date: str(input.date),
    time: str(input.time),
    name: str(input.name).replace(/\s+/g, " "),
    phone: normalisePhone(str(input.phone)),
    email: str(input.email).toLowerCase(),
    address: str(input.address),
    notes: str(input.notes),
  };
  const errors: FieldErrors = {};
  if (service && service.id !== data.serviceId) service = undefined;

  if (!service) errors.serviceId = "Please choose a service.";
  if (!isValidDate(data.date)) errors.date = "Please choose a date.";
  if (!TIME_RE.test(data.time)) errors.time = "Please choose a time.";
  if (data.name.length < 2) errors.name = "Please enter your full name.";
  else if (data.name.length > 80) errors.name = "Name is too long.";
  if (!isValidPhone(data.phone)) errors.phone = "Enter a valid phone number, e.g. 0803 123 4567.";
  if (!EMAIL_RE.test(data.email) || data.email.length > 120) errors.email = "Enter a valid email address.";
  if (service?.location === "home") {
    if (data.address.length < 8) errors.address = "Please enter the full address for your home appointment.";
    else if (data.address.length > 240) errors.address = "Address is too long.";
  }
  if (data.notes.length > 500) errors.notes = "Notes must be under 500 characters.";

  if (Object.keys(errors).length || !service) return { errors };
  return {
    errors,
    data: {
      ...data,
      address: service.location === "home" ? data.address : undefined,
      notes: data.notes || undefined,
      service,
    },
  };
}
