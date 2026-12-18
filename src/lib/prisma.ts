import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export async function getDatabaseStatus(): Promise<{
  ready: boolean;
  reason?: "missing_env" | "unreachable_or_unmigrated";
}> {
  if (!process.env.DATABASE_URL) {
    return { ready: false, reason: "missing_env" };
  }
  try {
    await prisma.category.count();
    return { ready: true };
  } catch {
    return { ready: false, reason: "unreachable_or_unmigrated" };
  }
}
