import { isAdmin, requireAdminMutation, unauthorized } from "@/lib/auth";
import { parseService } from "@/lib/admin-validation";
import { createService, listServices, reorderServices } from "@/lib/catalog";

const noStore = { "Cache-Control": "no-store" };
const fail = (err: unknown) => {
  console.error("Services admin failed", err);
  return Response.json({ error: "Couldn't save. Please try again." }, { status: 500 });
};

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  try {
    return Response.json({ services: await listServices() }, { headers: noStore });
  } catch (err) {
    return fail(err);
  }
}

/** Add a service. */
export async function POST(request: Request) {
  const denied = await requireAdminMutation(request);
  if (denied) return denied;
  const parsed = parseService(await request.json().catch(() => ({})));
  if (parsed.error !== undefined) return Response.json({ error: parsed.error }, { status: 422 });
  try {
    return Response.json({ service: await createService(parsed.data) }, { status: 201 });
  } catch (err) {
    return fail(err);
  }
}

/** Save the menu order: { ids: string[] } */
export async function PUT(request: Request) {
  const denied = await requireAdminMutation(request);
  if (denied) return denied;
  const body = await request.json().catch(() => ({}));
  if (!Array.isArray(body.ids) || !body.ids.every((id: unknown) => typeof id === "string"))
    return Response.json({ error: "Invalid order." }, { status: 400 });
  try {
    return Response.json({ services: await reorderServices(body.ids) });
  } catch (err) {
    return fail(err);
  }
}
