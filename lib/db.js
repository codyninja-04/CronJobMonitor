import { PrismaClient } from "@prisma/client";

// Reuse a single PrismaClient across hot reloads in dev and across lambda
// invocations in production. Creating a new client per request exhausts the
// database connection pool.
const globalForPrisma = globalThis;

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;
