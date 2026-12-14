import type { NextRequest } from "next/server";
import { addDays, daysInMonth, getDayStatus, getSlots, isValidDate, lagosNow } from "@/lib/booking/availability";
import { activeBookingsBetween, getSettings } from "@/lib/booking/store";
import type { DayStatus } from "@/lib/booking/types";
import { getActiveService } from "@/lib/catalog";

/**
 * GET /api/availability?serviceId=…&month=YYYY-MM  -> status for every day in the month
 * GET /api/availability?serviceId=…&date=YYYY-MM-DD -> start times for that day
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const now = lagosNow();
  const headers = { "Cache-Control": "no-store" };

  try {
    const service = await getActiveService(params.get("serviceId") ?? "");
    if (!service) return Response.json({ error: "Unknown service." }, { status: 400 });
    const settings = await getSettings();

    const date = params.get("date");
    if (date) {
      if (!isValidDate(date)) return Response.json({ error: "Invalid date." }, { status: 400 });
      const bookings = await activeBookingsBetween(date, date);
      return Response.json({ date, slots: getSlots(date, service.durationMinutes, { settings, bookings, now }) }, { headers });
    }

    // No month given -> the current month in Abuja.
    const month = params.get("month") || now.date.slice(0, 7);
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      return Response.json({ error: "Invalid month." }, { status: 400 });
    }
    const dates = daysInMonth(month);
    const bookings = await activeBookingsBetween(dates[0], dates[dates.length - 1]);
    const ctx = { settings, bookings, now };
    const days: Record<string, DayStatus> = {};
    for (const d of dates) days[d] = getDayStatus(d, service.durationMinutes, ctx);

    return Response.json(
      { month, today: now.date, maxDate: addDays(now.date, settings.maxAdvanceDays), days },
      { headers },
    );
  } catch (err) {
    console.error("Availability failed", err);
    return Response.json({ error: "Availability is temporarily unavailable." }, { status: 500 });
  }
}
