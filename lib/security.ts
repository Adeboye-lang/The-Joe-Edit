import { prisma } from "@/lib/db";

const MAX_MEMORY_ENTRIES = 1000;
const g = globalThis as unknown as { __jeRateMem?: Map<string, { count: number; resetAt: number; blockedTo: number }> };
const mem = (g.__jeRateMem ??= new Map());

/** Extracts the client IP, preferring edge-injected headers that cannot be spoofed behind Vercel. */
export function getClientIp(request: Request): string {
  const vercelIp = request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  if (vercelIp) return vercelIp;
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;
  const xff = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return xff || "unknown";
}

/** Rejects cross-site mutating requests using Fetch Metadata and Origin/Referer host checks. */
export function isSameOrigin(request: Request): boolean {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") return false;

  const expectedHost = (request.headers.get("x-forwarded-host") || request.headers.get("host") || "").toLowerCase();
  if (!expectedHost) return true;

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).host.toLowerCase() === expectedHost;
    } catch {
      return false;
    }
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      return new URL(referer).host.toLowerCase() === expectedHost;
    } catch {
      return false;
    }
  }

  return true;
}

type LimitOptions = {
  max: number;
  windowMs: number;
  blockMs?: number;
};

type LimitResult = {
  allowed: boolean;
  retryAfterSec: number;
};

function checkMemoryLimit(key: string, { max, windowMs, blockMs }: LimitOptions, nowMs: number): LimitResult {
  if (mem.size >= MAX_MEMORY_ENTRIES) {
    for (const [k, v] of mem) {
      if (v.resetAt <= nowMs && v.blockedTo <= nowMs) mem.delete(k);
    }
    if (mem.size >= MAX_MEMORY_ENTRIES) {
      const oldest = mem.keys().next().value;
      if (oldest) mem.delete(oldest);
    }
  }
  const existing = mem.get(key);
  if (existing && existing.blockedTo > nowMs) {
    return { allowed: false, retryAfterSec: Math.ceil((existing.blockedTo - nowMs) / 1000) };
  }
  const active = existing && existing.resetAt > nowMs ? existing : { count: 0, resetAt: nowMs + windowMs, blockedTo: 0 };
  active.count += 1;
  if (active.count > max) {
    active.blockedTo = nowMs + (blockMs ?? windowMs);
    mem.set(key, active);
    return { allowed: false, retryAfterSec: Math.ceil((active.blockedTo - nowMs) / 1000) };
  }
  mem.set(key, active);
  return { allowed: true, retryAfterSec: 0 };
}

/**
 * Distributed rate limiter backed by PostgreSQL (with a bounded in-memory fallback).
 * Works across Vercel serverless instances.
 */
export async function checkRateLimit(key: string, opts: LimitOptions): Promise<LimitResult> {
  const nowMs = Date.now();
  const now = new Date(nowMs);
  try {
    // Periodically clean up expired buckets so the RateLimit table stays compact.
    if (Math.random() < 0.05) {
      await prisma.rateLimit.deleteMany({
        where: { resetAt: { lt: now }, OR: [{ blockedTo: null }, { blockedTo: { lt: now } }] },
      });
    }

    return await prisma.$transaction(async (tx) => {
      const existing = await tx.rateLimit.findUnique({ where: { key } });
      if (existing?.blockedTo && existing.blockedTo.getTime() > nowMs) {
        return { allowed: false, retryAfterSec: Math.ceil((existing.blockedTo.getTime() - nowMs) / 1000) };
      }

      const expired = !existing || existing.resetAt.getTime() <= nowMs;
      const nextCount = expired ? 1 : existing.count + 1;
      const nextResetAt = expired ? new Date(nowMs + opts.windowMs) : existing.resetAt;
      const exceeded = nextCount > opts.max;
      const nextBlockedTo = exceeded ? new Date(nowMs + (opts.blockMs ?? opts.windowMs)) : null;

      await tx.rateLimit.upsert({
        where: { key },
        create: { key, count: nextCount, resetAt: nextResetAt, blockedTo: nextBlockedTo },
        update: { count: nextCount, resetAt: nextResetAt, blockedTo: nextBlockedTo },
      });

      if (exceeded && nextBlockedTo) {
        return { allowed: false, retryAfterSec: Math.ceil((nextBlockedTo.getTime() - nowMs) / 1000) };
      }
      return { allowed: true, retryAfterSec: 0 };
    });
  } catch {
    return checkMemoryLimit(key, opts, nowMs);
  }
}

export async function resetRateLimit(key: string) {
  mem.delete(key);
  try {
    await prisma.rateLimit.deleteMany({ where: { key } });
  } catch {
    /* ignore */
  }
}

export function tooManyRequests(retryAfterSec: number, message = "Too many requests. Please wait a moment and try again.") {
  return Response.json(
    { error: message },
    { status: 429, headers: { "Retry-After": String(Math.max(1, retryAfterSec)) } },
  );
}
