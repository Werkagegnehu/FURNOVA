import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { PRODUCT_CARD_INCLUDE, serializeProduct } from "@/lib/catalog";
import {
  apiError,
  apiOk,
  handleApiError,
  requireAuthenticatedUser,
} from "@/lib/api-helpers";

const toggleSchema = z.object({
  productId: z.string().cuid(),
});

export async function GET() {
  const auth = await requireAuthenticatedUser();
  if (auth.error) return auth.error;

  const wishlist = await prisma.wishlist.findUnique({
    where: { userId: auth.user.id },
    include: {
      items: {
        orderBy: { createdAt: "desc" },
        include: {
          product: {
            include: PRODUCT_CARD_INCLUDE,
          },
        },
      },
    },
  });

  const products = (wishlist?.items ?? [])
    .filter((item) => item.product.isActive)
    .map((item) => serializeProduct(item.product));

  return apiOk({ products });
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuthenticatedUser();
    if (auth.error) return auth.error;

    const body = await req.json();
    const parsed = toggleSchema.parse(body);

    const product = await prisma.product.findUnique({
      where: { id: parsed.productId },
      select: { id: true, isActive: true },
    });
    if (!product || !product.isActive) {
      return apiError("Product not found.", 404);
    }

    const wishlist = await prisma.wishlist.upsert({
      where: { userId: auth.user.id },
      create: { userId: auth.user.id },
      update: {},
    });

    const existing = await prisma.wishlistItem.findUnique({
      where: {
        wishlistId_productId: {
          wishlistId: wishlist.id,
          productId: parsed.productId,
        },
      },
    });

    let saved: boolean;
    if (existing) {
      await prisma.wishlistItem.delete({ where: { id: existing.id } });
      saved = false;
    } else {
      await prisma.wishlistItem.create({
        data: {
          wishlistId: wishlist.id,
          productId: parsed.productId,
        },
      });
      saved = true;
    }

    const count = await prisma.wishlistItem.count({
      where: { wishlistId: wishlist.id },
    });

    return apiOk({ saved, wishlistCount: count });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAuthenticatedUser();
  if (auth.error) return auth.error;

  const productId = req.nextUrl.searchParams.get("productId");
  const wishlist = await prisma.wishlist.findUnique({
    where: { userId: auth.user.id },
  });
  if (!wishlist) {
    return apiOk({ wishlistCount: 0 });
  }

  if (productId) {
    await prisma.wishlistItem.deleteMany({
      where: { wishlistId: wishlist.id, productId },
    });
  } else {
    await prisma.wishlistItem.deleteMany({
      where: { wishlistId: wishlist.id },
    });
  }

  const count = await prisma.wishlistItem.count({
    where: { wishlistId: wishlist.id },
  });

  return apiOk({ wishlistCount: count });
}
