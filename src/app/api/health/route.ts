import { prisma } from "@/lib/prisma";
import { apiError, apiOk } from "@/lib/api-helpers";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return apiOk({ status: "ok", database: "connected" });
  } catch {
    return apiError("Database connection unavailable", 503);
  }
}
