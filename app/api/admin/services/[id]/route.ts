import type { NextRequest } from "next/server";
import { requireAdminMutation } from "@/lib/auth";
import { parseService } from "@/lib/admin-validation";
import { deleteService, updateService } from "@/lib/catalog";

export async function PATCH(request: NextRequest, ctx: RouteContext<"/api/admin/services/[id]">) {
  const denied = await requireAdminMutation(request);
  if (denied) return denied;
  const { id } = await ctx.params;
  const parsed = parseService(await request.json().catch(() => ({})));
  if (parsed.error !== undefined) return Response.json({ error: parsed.error }, { status: 422 });
  try {
    const service = await updateService(id, parsed.data);
    if (!service) return Response.json({ error: "Service not found." }, { status: 404 });
    return Response.json({ service });
  } catch (err) {
    console.error("Update service failed", err);
    return Response.json({ error: "Couldn't save. Please try again." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, ctx: RouteContext<"/api/admin/services/[id]">) {
  const denied = await requireAdminMutation(request);
  if (denied) return denied;
  const { id } = await ctx.params;
  if (!(await deleteService(id))) return Response.json({ error: "Service not found." }, { status: 404 });
  return Response.json({ ok: true });
}
