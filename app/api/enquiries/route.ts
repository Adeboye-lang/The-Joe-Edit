import { validateEnquiry } from "@/lib/academy";
import { createEnquiry } from "@/lib/booking/store";
import { checkRateLimit, getClientIp, tooManyRequests } from "@/lib/security";

/** POST /api/enquiries — Nail Academy enrolment / interest form */
export async function POST(request: Request) {
  const ip = getClientIp(request);
  const ipLimit = await checkRateLimit(`enquiry:ip:${ip}`, { max: 8, windowMs: 10 * 60_000 });
  if (!ipLimit.allowed) return tooManyRequests(ipLimit.retryAfterSec);

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  if (typeof body.company === "string" && body.company.trim()) {
    return Response.json({ error: "Unable to send enquiry." }, { status: 400 });
  }

  const { errors, data } = validateEnquiry(body);
  if (!data) return Response.json({ error: "Please check the highlighted fields.", fieldErrors: errors }, { status: 422 });

  try {
    await createEnquiry(data);
    return Response.json({ ok: true }, { status: 201 });
  } catch (err) {
    console.error("Enquiry failed", err);
    return Response.json({ error: "Something went wrong. Please try again or message us on WhatsApp." }, { status: 500 });
  }
}
