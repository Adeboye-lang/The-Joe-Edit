import { isAdmin, requireAdminMutation, unauthorized } from "@/lib/auth";
import { parseClass } from "@/lib/admin-validation";
import { createClass, listClasses, listEnrolments } from "@/lib/catalog";

/** Classes (with all dates) and every seat booking. */
export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  try {
    const [classes, enrolments] = await Promise.all([listClasses(), listEnrolments()]);
    return Response.json({ classes, enrolments }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("Classes admin failed", err);
    return Response.json({ error: "Couldn't load classes." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const denied = await requireAdminMutation(request);
  if (denied) return denied;
  const parsed = parseClass(await request.json().catch(() => ({})));
  if (parsed.error !== undefined) return Response.json({ error: parsed.error }, { status: 422 });
  try {
    return Response.json({ class: await createClass(parsed.data) }, { status: 201 });
  } catch (err) {
    console.error("Create class failed", err);
    return Response.json({ error: "Couldn't save. Please try again." }, { status: 500 });
  }
}
