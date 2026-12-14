import type { NextRequest } from "next/server";
import { requireAdminMutation } from "@/lib/auth";
import { parseSession } from "@/lib/admin-validation";
import { deleteSession, updateSession } from "@/lib/catalog";

export async function PATCH(request: NextRequest, ctx: RouteContext<"/api/admin/sessions/[id]">) {
  const denied = await requireAdminMutation(request);
  if (denied) return denied;
  const { id } = await ctx.params;
  const parsed = parseSession(await request.json().catch(() => ({})));
  if (parsed.error !== undefined) return Response.json({ error: parsed.error }, { status: 422 });
  try {
    const cls = await updateSession(id, parsed.data);
    if (!cls) return Response.json({ error: "Class date not found." }, { status: 404 });
    return Response.json({ class: cls });
  } catch (err) {
    console.error("Update session failed", err);
    return Response.json({ error: "Couldn't save. Please try again." }, { status: 500 });
  }
}

/** Removes a class date. Seat bookings on it are kept so you still have the students' details. */
export async function DELETE(request: NextRequest, ctx: RouteContext<"/api/admin/sessions/[id]">) {
  const denied = await requireAdminMutation(request);
  if (denied) return denied;
  const { id } = await ctx.params;
  const cls = await deleteSession(id);
  if (!cls) return Response.json({ error: "Class date not found." }, { status: 404 });
  return Response.json({ class: cls });
}
