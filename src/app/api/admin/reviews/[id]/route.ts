import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiOk, handleApiError, requireAdminUser } from "@/lib/api-helpers";

const statusSchema = z.object({
  status: z.enum(["PUBLISHED", "PENDING", "HIDDEN"]),
});

async function recalculateProductRating(productId: string) {
  const stats = await prisma.review.aggregate({
    where: { productId, status: "PUBLISHED" },
    _avg: { rating: true },
    _count: { id: true },
  });
  await prisma.product.update({
    where: { id: productId },
    data: {
      ratingAverage: Number((stats._avg.rating ?? 0).toFixed(2)),
      reviewCount: stats._count.id,
    },
  });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdminUser();
    if (auth.error) return auth.error;
    const { id } = await context.params;

    const body = await req.json();
    const { status } = statusSchema.parse(body);

    const review = await prisma.review.update({
      where: { id },
      data: { status },
    });

    await recalculateProductRating(review.productId);
    return apiOk({ review });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdminUser();
    if (auth.error) return auth.error;
    const { id } = await context.params;

    const deleted = await prisma.review.delete({ where: { id } });
    await recalculateProductRating(deleted.productId);
    return apiOk({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
