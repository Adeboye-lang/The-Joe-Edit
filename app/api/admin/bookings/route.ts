import { isAdmin, unauthorized } from "@/lib/auth";
import { listBookings } from "@/lib/booking/store";

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  return Response.json({ bookings: await listBookings() }, { headers: { "Cache-Control": "no-store" } });
}
