/**
 * NAIL ACADEMY — starting content only.
 * Classes, dates, times and seats are managed in the owner dashboard (/admin → Academy).
 * These classes are loaded into the database the first time the site runs.
 */
export type DefaultClass = {
  id: string;
  level: string;
  title: string;
  text: string;
  image: string;
  format: string;
  duration: string;
  fee: number | null;
  schedule: string;
};

export const DEFAULT_CLASSES: DefaultClass[] = [
  {
    id: "beginner-technician",
    level: "Foundation",
    title: "Beginner Nail Technician",
    text: "Nail anatomy, hygiene and sanitation, prep, gel polish application and building your first client base.",
    image: "/images/academy.jpg",
    format: "In person",
    duration: "",
    fee: null,
    schedule: "Start on a date that suits you",
  },
  {
    id: "extensions-masterclass",
    level: "Advanced",
    title: "Extensions Masterclass",
    text: "Gel-X and sculpted extensions, structure and apex building, shaping, and achieving long-lasting results.",
    image: "/images/service-acrylic.jpg",
    format: "In person",
    duration: "",
    fee: null,
    schedule: "Start on a date that suits you",
  },
  {
    id: "nail-art-design",
    level: "Specialist",
    title: "Nail Art & Design",
    text: "Chrome, French variations, hand-painted art, 3D detail and creating a signature portfolio.",
    image: "/images/service-art.jpg",
    format: "In person",
    duration: "",
    fee: null,
    schedule: "Start on a date that suits you",
  },
];

export const experienceLevels = ["Complete beginner", "Some experience", "Working nail technician"] as const;

export type EnquiryStatus = "new" | "contacted" | "enrolled";

export type Enquiry = {
  id: string;
  name: string;
  phone: string;
  email: string;
  programme: string;
  experience: string;
  message?: string;
  status: EnquiryStatus;
  createdAt: string;
  updatedAt: string;
};

export type EnquiryInput = Pick<Enquiry, "name" | "phone" | "email" | "programme" | "experience" | "message">;
export type EnquiryErrors = Partial<Record<keyof EnquiryInput, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Shared by the form (client) and API (server). */
export function validateEnquiry(input: Partial<Record<keyof EnquiryInput, unknown>>): {
  errors: EnquiryErrors;
  data?: EnquiryInput;
} {
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const data = {
    name: str(input.name).replace(/\s+/g, " "),
    phone: str(input.phone).replace(/[\s\-().]/g, ""),
    email: str(input.email).toLowerCase(),
    programme: str(input.programme),
    experience: str(input.experience),
    message: str(input.message),
  };
  const errors: EnquiryErrors = {};
  if (data.name.length < 2) errors.name = "Please enter your full name.";
  else if (data.name.length > 80) errors.name = "Name is too long.";
  if (!/^\+?\d{10,15}$/.test(data.phone)) errors.phone = "Enter a valid phone number, e.g. 0803 123 4567.";
  if (!EMAIL_RE.test(data.email) || data.email.length > 120) errors.email = "Enter a valid email address.";
  if (!data.programme) errors.programme = "Please choose a class.";
  else if (data.programme.length > 120) errors.programme = "Class name is too long.";
  if (!(experienceLevels as readonly string[]).includes(data.experience)) errors.experience = "Please tell us your experience level.";
  if (data.message.length > 800) errors.message = "Message must be under 800 characters.";
  if (Object.keys(errors).length) return { errors };
  return { errors, data: { ...data, message: data.message || undefined } };
}

/** Older enquiries stored a class id; newer ones store the class title. */
export function programmeTitle(value: string) {
  return DEFAULT_CLASSES.find((p) => p.id === value)?.title ?? value;
}

// ——— Classes, dates and seat bookings (managed in the dashboard) ———

export type ClassSession = {
  id: string;
  classId: string;
  date: string;
  endDate?: string;
  startTime: string;
  endTime?: string;
  seats: number;
  seatsTaken: number;
  note?: string;
};

export type AcademyClass = {
  id: string;
  title: string;
  level: string;
  description: string;
  image: string;
  format: string;
  duration: string;
  fee: number | null;
  active: boolean;
  sortOrder: number;
  sessions: ClassSession[];
};

export type EnrolmentStatus = "confirmed" | "attended" | "cancelled";

export type ClassEnrolment = {
  id: string;
  reference: string;
  sessionId?: string;
  classTitle: string;
  date: string;
  endDate?: string;
  startTime: string;
  fee: number | null;
  name: string;
  phone: string;
  email: string;
  experience: string;
  message?: string;
  status: EnrolmentStatus;
  createdAt: string;
};

export type ClassBookingInput = { sessionId: string; name: string; phone: string; email: string; experience: string; message?: string };
export type ClassBookingErrors = Partial<Record<keyof ClassBookingInput, string>>;

/** Shared by the class booking form (client) and API (server). */
export function validateClassBooking(input: Partial<Record<keyof ClassBookingInput, unknown>>): {
  errors: ClassBookingErrors;
  data?: ClassBookingInput;
} {
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const data = {
    sessionId: str(input.sessionId),
    name: str(input.name).replace(/\s+/g, " "),
    phone: str(input.phone).replace(/[\s\-().]/g, ""),
    email: str(input.email).toLowerCase(),
    experience: str(input.experience),
    message: str(input.message),
  };
  const errors: ClassBookingErrors = {};
  if (!data.sessionId) errors.sessionId = "Please choose a class date.";
  if (data.name.length < 2) errors.name = "Please enter your full name.";
  else if (data.name.length > 80) errors.name = "Name is too long.";
  if (!/^\+?\d{10,15}$/.test(data.phone)) errors.phone = "Enter a valid phone number, e.g. 0803 123 4567.";
  if (!EMAIL_RE.test(data.email) || data.email.length > 120) errors.email = "Enter a valid email address.";
  if (!(experienceLevels as readonly string[]).includes(data.experience)) errors.experience = "Please tell us your experience level.";
  if (data.message.length > 800) errors.message = "Message must be under 800 characters.";
  if (Object.keys(errors).length) return { errors };
  return { errors, data: { ...data, message: data.message || undefined } };
}

/** "Sat 9 Jan" or "Sat 9 Jan to Mon 11 Jan" */
export function sessionDates(s: { date: string; endDate?: string | null }, fmt: (d: string) => string) {
  return s.endDate && s.endDate !== s.date ? `${fmt(s.date)} to ${fmt(s.endDate)}` : fmt(s.date);
}
