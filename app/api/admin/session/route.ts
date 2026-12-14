import { cookies } from "next/headers";
import { checkPassword, createSessionToken, isAdmin, isAdminConfigured, SESSION_COOKIE } from "@/lib/auth";
import { checkRateLimit, getClientIp, isSameOrigin, resetRateLimit, tooManyRequests } from "@/lib/security";

export async function GET() {
  return Response.json(
    { authenticated: await isAdmin(), configured: isAdminConfigured() },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Forbidden request origin." }, { status: 403 });
  }
  if (!isAdminConfigured()) {
    return Response.json({ error: "Admin password is not set. Add ADMIN_PASSWORD to environment variables." }, { status: 503 });
  }

  const ip = getClientIp(request);
  const ipKey = `login:ip:${ip}`;
  const globalKey = "login:global";

  let password = "";
  try {
    const body = await request.json();
    password = typeof body.password === "string" ? body.password : "";
  } catch {
    /* fall through */
  }

  if (!checkPassword(password)) {
    const [ipLimit, globalLimit] = await Promise.all([
      checkRateLimit(ipKey, { max: 5, windowMs: 10 * 60_000, blockMs: 5 * 60_000 }),
      checkRateLimit(globalKey, { max: 20, windowMs: 5 * 60_000, blockMs: 5 * 60_000 }),
    ]);
    if (!ipLimit.allowed || !globalLimit.allowed) {
      return tooManyRequests(Math.max(ipLimit.retryAfterSec, globalLimit.retryAfterSec), "Too many login attempts. Please wait a few minutes and try again.");
    }
    return Response.json({ error: "Incorrect password." }, { status: 401 });
  }

  await resetRateLimit(ipKey);

  const { token, maxAge } = createSessionToken();
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  });
  return Response.json({ authenticated: true });
}

export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Forbidden request origin." }, { status: 403 });
  }
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  return Response.json({ authenticated: false });
}
