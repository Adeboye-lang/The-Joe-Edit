import { createBooking } from "@/lib/booking/store";
import type { PublicBooking } from "@/lib/booking/types";
import { validateBooking } from "@/lib/booking/validation";
import { getActiveService } from "@/lib/catalog";
import { checkRateLimit, getClientIp, tooManyRequests } from "@/lib/security";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const ipLimit = await checkRateLimit(`booking:ip:${ip}`, { max: 10, windowMs: 10 * 60_000 });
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

  let service;
  try {
    service = await getActiveService(typeof body.serviceId === "string" ? body.serviceId : "");
  } catch (err) {
    console.error("Service lookup failed", err);
    return Response.json({ error: "Something went wrong. Please try again or message us on WhatsApp." }, { status: 500 });
  }
  const { errors, data } = validateBooking(body, service);
  if (!data) {
    return Response.json({ error: "Please check the highlighted fields.", fieldErrors: errors }, { status: 422 });
  }

  const emailLimit = await checkRateLimit(`booking:email:${data.email}`, { max: 5, windowMs: 60 * 60_000 });
  if (!emailLimit.allowed) {
    return tooManyRequests(emailLimit.retryAfterSec, "Too many recent bookings for this email. Please message us on WhatsApp if you need help.");
  }

  try {
    const booking = await createBooking({
      serviceId: data.service.id,
      serviceName: data.service.name,
      price: data.service.price,
      priceFrom: Boolean(data.service.priceFrom),
      location: data.service.location,
      durationMinutes: data.service.durationMinutes,
      date: data.date,
      time: data.time,
      name: data.name,
      phone: data.phone,
      email: data.email,
      address: data.address,
      notes: data.notes,
    });

    if (!booking) {
      return Response.json(
        { error: "Sorry, that time was just booked or is no longer available. Please pick another slot.", code: "SLOT_TAKEN" },
        { status: 409 },
      );
    }

    const result: PublicBooking = {
      reference: booking.reference,
      serviceName: booking.serviceName,
      price: booking.price,
      priceFrom: booking.priceFrom,
      location: booking.location,
      durationMinutes: booking.durationMinutes,
      date: booking.date,
      time: booking.time,
      name: booking.name,
      email: booking.email,
      phone: booking.phone,
      address: booking.address,
    };
    return Response.json({ booking: result }, { status: 201 });
  } catch (err) {
    console.error("Booking failed", err);
    return Response.json({ error: "Something went wrong. Please try again or message us on WhatsApp." }, { status: 500 });
  }
}
