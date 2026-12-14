import type { NextRequest } from "next/server";
import { requireAdminMutation } from "@/lib/auth";
import { parseSession } from "@/lib/admin-validation";
import { addSession } from "@/lib/catalog";

/** Add a date/time to a class. */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/admin/classes/[id]/sessions">) {
  const denied = await requireAdminMutation(request);
  if (denied) return denied;
  const { id } = await ctx.params;
  const parsed = parseSession(await request.json().catch(() => ({})));
  if (parsed.error !== undefined) return Response.json({ error: parsed.error }, { status: 422 });
  try {
    const cls = await addSession(id, parsed.data);
    if (!cls) return Response.json({ error: "Class not found." }, { status: 404 });
    return Response.json({ class: cls }, { status: 201 });
  } catch (err) {
    console.error("Add session failed", err);
    return Response.json({ error: "Couldn't save. Please try again." }, { status: 500 });
  }
}
