import type { NextRequest } from "next/server";
import type { EnquiryStatus } from "@/lib/academy";
import { requireAdminMutation } from "@/lib/auth";
import { deleteEnquiry, setEnquiryStatus } from "@/lib/booking/store";

const STATUSES: EnquiryStatus[] = ["new", "contacted", "enrolled"];

export async function PATCH(request: NextRequest, ctx: RouteContext<"/api/admin/enquiries/[id]">) {
  const denied = await requireAdminMutation(request);
  if (denied) return denied;
  const { id } = await ctx.params;
  const body = await request.json().catch(() => ({}));
  if (!STATUSES.includes(body.status)) return Response.json({ error: "Invalid status." }, { status: 400 });

  const enquiry = await setEnquiryStatus(id, body.status);
  if (!enquiry) return Response.json({ error: "Enquiry not found." }, { status: 404 });
  return Response.json({ enquiry });
}

export async function DELETE(request: NextRequest, ctx: RouteContext<"/api/admin/enquiries/[id]">) {
  const denied = await requireAdminMutation(request);
  if (denied) return denied;
  const { id } = await ctx.params;
  if (!(await deleteEnquiry(id))) return Response.json({ error: "Enquiry not found." }, { status: 404 });
  return Response.json({ ok: true });
}
