import { connection } from "next/server";
import { prisma } from "@/lib/db";

/** GET /api/health — verifies app and PostgreSQL database connectivity at request time. */
export async function GET() {
  await connection();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("Healthcheck failed", err);
    return Response.json({ ok: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
