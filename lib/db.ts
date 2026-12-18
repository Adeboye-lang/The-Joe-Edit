import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/lib/generated/prisma/client";

/**
 * Shared Prisma client (PostgreSQL via @prisma/adapter-pg).
 * Cached on globalThis so dev hot-reloads and warm serverless functions reuse one pool.
 * Lazily initialized so importing `@/lib/db` during Next.js build never requires a live DB.
 */
const g = globalThis as unknown as { __joeEditPrisma?: PrismaClient };

function getClient(): PrismaClient {
  if (g.__joeEditPrisma) return g.__joeEditPrisma;
  const connectionString =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.PRISMA_DATABASE_URL ||
    process.env.POSTGRES_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured");
  }
  const adapter = new PrismaPg({ connectionString, max: 5 });
  g.__joeEditPrisma = new PrismaClient({ adapter });
  return g.__joeEditPrisma;
}

export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getClient();
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
