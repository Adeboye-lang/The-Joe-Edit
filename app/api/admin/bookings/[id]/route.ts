import type { NextRequest } from "next/server";
import { requireAdminMutation } from "@/lib/auth";
import { deleteBooking, setBookingStatus } from "@/lib/booking/store";
import type { BookingStatus } from "@/lib/booking/types";

const STATUSES: BookingStatus[] = ["confirmed", "completed", "cancelled"];

export async function PATCH(request: NextRequest, ctx: RouteContext<"/api/admin/bookings/[id]">) {
  const denied = await requireAdminMutation(request);
  if (denied) return denied;
  const { id } = await ctx.params;
  const body = await request.json().catch(() => ({}));
  if (!STATUSES.includes(body.status)) return Response.json({ error: "Invalid status." }, { status: 400 });

  const result = await setBookingStatus(id, body.status);
  if (result.ok) return Response.json({ booking: result.booking });
  if (result.reason === "NOT_FOUND") return Response.json({ error: "Booking not found." }, { status: 404 });
  return Response.json(
    { error: "That slot has since been taken or blocked, so this booking can't be restored." },
    { status: 409 },
  );
}

export async function DELETE(request: NextRequest, ctx: RouteContext<"/api/admin/bookings/[id]">) {
  const denied = await requireAdminMutation(request);
  if (denied) return denied;
  const { id } = await ctx.params;
  if (!(await deleteBooking(id))) return Response.json({ error: "Booking not found." }, { status: 404 });
  return Response.json({ ok: true });
}
