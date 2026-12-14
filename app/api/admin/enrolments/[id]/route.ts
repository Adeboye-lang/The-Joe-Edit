import type { NextRequest } from "next/server";
import type { EnrolmentStatus } from "@/lib/academy";
import { requireAdminMutation } from "@/lib/auth";
import { deleteEnrolment, setEnrolmentStatus } from "@/lib/catalog";

const STATUSES: EnrolmentStatus[] = ["confirmed", "attended", "cancelled"];

export async function PATCH(request: NextRequest, ctx: RouteContext<"/api/admin/enrolments/[id]">) {
  const denied = await requireAdminMutation(request);
  if (denied) return denied;
  const { id } = await ctx.params;
  const body = await request.json().catch(() => ({}));
  if (!STATUSES.includes(body.status)) return Response.json({ error: "Invalid status." }, { status: 400 });
  const result = await setEnrolmentStatus(id, body.status);
  if (result.ok) return Response.json({ enrolment: result.enrolment });
  if (result.reason === "NOT_FOUND") return Response.json({ error: "Seat booking not found." }, { status: 404 });
  return Response.json({ error: "That class date is full, so this seat can't be restored." }, { status: 409 });
}

export async function DELETE(request: NextRequest, ctx: RouteContext<"/api/admin/enrolments/[id]">) {
  const denied = await requireAdminMutation(request);
  if (denied) return denied;
  const { id } = await ctx.params;
  if (!(await deleteEnrolment(id))) return Response.json({ error: "Seat booking not found." }, { status: 404 });
  return Response.json({ ok: true });
}
