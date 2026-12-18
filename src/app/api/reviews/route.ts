import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { reviewSchema } from "@/lib/validation";
import {
  apiError,
  apiOk,
  handleApiError,
  requireAuthenticatedUser,
} from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuthenticatedUser();
    if (auth.error) return auth.error;

    const body = await req.json();
    const parsed = reviewSchema.parse(body);

    const product = await prisma.product.findFirst({
      where: { id: parsed.productId, isActive: true },
    });
    if (!product) {
      return apiError("Product not found.", 404);
    }

    const verifiedPurchase = await prisma.orderItem.findFirst({
      where: {
        productId: parsed.productId,
        order: {
          userId: auth.user.id,
          status: { in: ["CONFIRMED", "PROCESSING", "CRAFTING", "OUT_FOR_DELIVERY", "DELIVERED"] },
        },
      },
      select: { id: true },
    });

    const review = await prisma.$transaction(async (tx) => {
      const saved = await tx.review.upsert({
        where: {
          productId_userId: {
            productId: parsed.productId,
            userId: auth.user.id,
          },
        },
        create: {
          productId: parsed.productId,
          userId: auth.user.id,
          rating: parsed.rating,
          title: parsed.title,
          comment: parsed.comment,
          isVerifiedPurchase: Boolean(verifiedPurchase),
          status: "PUBLISHED",
        },
        update: {
          rating: parsed.rating,
          title: parsed.title,
          comment: parsed.comment,
          isVerifiedPurchase: Boolean(verifiedPurchase),
          status: "PUBLISHED",
        },
      });

      const stats = await tx.review.aggregate({
        where: { productId: parsed.productId, status: "PUBLISHED" },
        _avg: { rating: true },
        _count: { id: true },
      });

      await tx.product.update({
        where: { id: parsed.productId },
        data: {
          ratingAverage: Number((stats._avg.rating ?? 0).toFixed(2)),
          reviewCount: stats._count.id,
        },
      });

      return saved;
    });

    return apiOk(
      {
        review: {
          id: review.id,
          rating: review.rating,
          title: review.title,
          comment: review.comment,
          isVerifiedPurchase: review.isVerifiedPurchase,
          authorName: auth.user.name,
          createdAt: review.createdAt.toISOString(),
        },
      },
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
