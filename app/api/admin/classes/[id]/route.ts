import type { NextRequest } from "next/server";
import { requireAdminMutation } from "@/lib/auth";
import { parseClass } from "@/lib/admin-validation";
import { deleteClass, updateClass } from "@/lib/catalog";

export async function PATCH(request: NextRequest, ctx: RouteContext<"/api/admin/classes/[id]">) {
  const denied = await requireAdminMutation(request);
  if (denied) return denied;
  const { id } = await ctx.params;
  const parsed = parseClass(await request.json().catch(() => ({})));
  if (parsed.error !== undefined) return Response.json({ error: parsed.error }, { status: 422 });
  try {
    const cls = await updateClass(id, parsed.data);
    if (!cls) return Response.json({ error: "Class not found." }, { status: 404 });
    return Response.json({ class: cls });
  } catch (err) {
    console.error("Update class failed", err);
    return Response.json({ error: "Couldn't save. Please try again." }, { status: 500 });
  }
}

/** Deletes the class and its dates. Existing seat bookings are kept (with their details). */
export async function DELETE(request: NextRequest, ctx: RouteContext<"/api/admin/classes/[id]">) {
  const denied = await requireAdminMutation(request);
  if (denied) return denied;
  const { id } = await ctx.params;
  if (!(await deleteClass(id))) return Response.json({ error: "Class not found." }, { status: 404 });
  return Response.json({ ok: true });
}
