import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { isSameOrigin } from "@/lib/security";

/**
 * Minimal single-owner admin auth.
 * Set ADMIN_PASSWORD (and ideally ADMIN_SESSION_SECRET) in .env.local.
 * Sessions are signed, httpOnly cookies valid for 7 days.
 */

export const SESSION_COOKIE = "je_admin";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function secret() {
  const s = process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD;
  if (!s) throw new Error("ADMIN_PASSWORD is not configured");
  return s;
}

function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function isAdminConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD);
}

export function checkPassword(password: string) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  // Compare HMACs so lengths always match and timing doesn't leak.
  return safeEqual(sign(`pw:${password}`), sign(`pw:${expected}`));
}

export function createSessionToken() {
  const expires = String(Date.now() + SESSION_TTL_MS);
  return { token: `${expires}.${sign(expires)}`, maxAge: SESSION_TTL_MS / 1000 };
}

export function verifySessionToken(token: string | undefined) {
  if (!token || !isAdminConfigured()) return false;
  const [expires, sig] = token.split(".");
  if (!expires || !sig || !safeEqual(sig, sign(expires))) return false;
  return Number(expires) > Date.now();
}

export async function isAdmin() {
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value);
}

export function unauthorized() {
  return Response.json({ error: "Please sign in again." }, { status: 401 });
}

/** Verifies both same-origin CSRF protection and an active admin session. */
export async function requireAdminMutation(request: Request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Forbidden request origin." }, { status: 403 });
  }
  if (!(await isAdmin())) return unauthorized();
  return null;
}
