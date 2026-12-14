import { validateClassBooking } from "@/lib/academy";
import { lagosNow } from "@/lib/booking/availability";
import { enrol } from "@/lib/catalog";
import { checkRateLimit, getClientIp, tooManyRequests } from "@/lib/security";

/** POST /api/class-bookings: book a seat on a Nail Academy class date. */
export async function POST(request: Request) {
  const ip = getClientIp(request);
  const ipLimit = await checkRateLimit(`class:ip:${ip}`, { max: 10, windowMs: 10 * 60_000 });
  if (!ipLimit.allowed) return tooManyRequests(ipLimit.retryAfterSec);

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  // Honeypot: real users never fill this hidden field.
  if (typeof body.company === "string" && body.company.trim()) {
    return Response.json({ error: "Unable to complete booking." }, { status: 400 });
  }

  const { errors, data } = validateClassBooking(body);
  if (!data) return Response.json({ error: "Please check the highlighted fields.", fieldErrors: errors }, { status: 422 });

  try {
    const result = await enrol(data, lagosNow().date);
    if (!result.ok) {
      const message = {
        FULL: "Sorry, this class date is now full. Please choose another date or send us an enquiry.",
        PAST: "This class date has already started. Please choose another date.",
        NOT_FOUND: "This class date is no longer available. Please choose another date.",
      }[result.reason];
      return Response.json({ error: message, code: result.reason }, { status: 409 });
    }
    const e = result.enrolment;
    return Response.json(
      {
        enrolment: {
          reference: e.reference,
          classTitle: e.classTitle,
          date: e.date,
          endDate: e.endDate,
          startTime: e.startTime,
          fee: e.fee,
          name: e.name,
          phone: e.phone,
          email: e.email,
        },
      },
      { status: 201 },
    );
  } catch (err) {
    console.error("Class booking failed", err);
    return Response.json({ error: "Something went wrong. Please try again or message us on WhatsApp." }, { status: 500 });
  }
}
