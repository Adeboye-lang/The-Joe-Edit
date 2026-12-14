import { isAdmin, unauthorized } from "@/lib/auth";
import { listEnquiries } from "@/lib/booking/store";

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  return Response.json({ enquiries: await listEnquiries() }, { headers: { "Cache-Control": "no-store" } });
}
