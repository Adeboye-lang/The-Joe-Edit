// Prisma CLI configuration (migrations, generate).
import { config } from "dotenv";

// Load the same env files Next.js uses.
config({ path: [".env.local", ".env"], quiet: true });
import { defineConfig } from "prisma/config";

const cliUrl =
  process.env["DATABASE_URL_UNPOOLED"] ||
  process.env["POSTGRES_URL_NON_POOLING"] ||
  process.env["DATABASE_URL"] ||
  process.env["POSTGRES_PRISMA_URL"] ||
  process.env["POSTGRES_URL"];

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: cliUrl,
  },
});
