import type { ServiceLocation } from "@/lib/services";

export type DayHours = { open: boolean; start: string; end: string };

export type BlockedSlot = { date: string; time: string };

export type DateOverride = { date: string; open: boolean; start: string; end: string };

export type AvailabilitySettings = {
  /** Index 0 = Sunday … 6 = Saturday */
  weeklyHours: DayHours[];
  /** Minutes between possible start times */
  slotInterval: number;
  /** Extra minutes kept free after each appointment */
  bufferMinutes: number;
  /** Minimum notice before a same-day slot can be booked */
  leadTimeMinutes: number;
  /** How far ahead clients can book */
  maxAdvanceDays: number;
  /** Whole days off, "YYYY-MM-DD" */
  blockedDates: string[];
  /** Individual start times blocked by the owner */
  blockedSlots: BlockedSlot[];
  /** Date-specific opening hours overrides (e.g. open a Sunday or extend hours) */
  dateOverrides: DateOverride[];
};

export type BookingStatus = "confirmed" | "completed" | "cancelled";

export type Booking = {
  id: string;
  reference: string;
  serviceId: string;
  serviceName: string;
  price: number;
  priceFrom: boolean;
  location: ServiceLocation;
  durationMinutes: number;
  date: string;
  time: string;
  name: string;
  phone: string;
  email: string;
  address?: string;
  notes?: string;
  status: BookingStatus;
  createdAt: string;
  updatedAt: string;
};

export type Slot = { time: string; available: boolean };

export type DayStatus = "available" | "full" | "closed" | "unavailable";

export type PublicBooking = Pick<
  Booking,
  "reference" | "serviceName" | "price" | "priceFrom" | "location" | "durationMinutes" | "date" | "time" | "name" | "email" | "phone" | "address"
>;
