import { prisma } from "@/lib/prisma";
import { apiOk, handleApiError, requireAdminUser } from "@/lib/api-helpers";

export async function GET() {
  try {
    const auth = await requireAdminUser();
    if (auth.error) return auth.error;

    const reviews = await prisma.review.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, name: true, email: true } },
        product: { select: { id: true, name: true, slug: true } },
      },
    });

    return apiOk({ reviews });
  } catch (error) {
    return handleApiError(error);
  }
}
