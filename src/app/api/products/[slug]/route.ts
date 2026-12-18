import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { PRODUCT_CARD_INCLUDE, serializeProduct } from "@/lib/catalog";
import { apiError, apiOk, handleApiError } from "@/lib/api-helpers";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const product = await prisma.product.findFirst({
      where: {
        OR: [{ slug }, { id: slug }],
        isActive: true,
      },
      include: {
        ...PRODUCT_CARD_INCLUDE,
        reviews: {
          where: { status: "PUBLISHED" },
          orderBy: { createdAt: "desc" },
          include: {
            user: {
              select: { id: true, name: true },
            },
          },
        },
      },
    });

    if (!product) {
      return apiError("Product not found.", 404);
    }

    const related = await prisma.product.findMany({
      where: {
        isActive: true,
        id: { not: product.id },
        OR: [{ categoryId: product.categoryId }, { room: product.room }],
      },
      include: PRODUCT_CARD_INCLUDE,
      take: 4,
      orderBy: [{ isFeatured: "desc" }, { ratingAverage: "desc" }],
    });

    return apiOk({
      product: serializeProduct(product),
      reviews: product.reviews.map((rev) => ({
        id: rev.id,
        rating: rev.rating,
        title: rev.title,
        comment: rev.comment,
        isVerifiedPurchase: rev.isVerifiedPurchase,
        authorName: rev.user.name,
        createdAt: rev.createdAt.toISOString(),
      })),
      relatedProducts: related.map(serializeProduct),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
