import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, getOrCreateGuestToken } from "@/lib/auth";
import { PRODUCT_CARD_INCLUDE, serializeProduct } from "@/lib/catalog";
import { apiOk, handleApiError } from "@/lib/api-helpers";

const viewSchema = z.object({
  productId: z.string().cuid(),
});

export async function GET(req: NextRequest) {
  try {
    const excludeId = req.nextUrl.searchParams.get("excludeId");
    const user = await getCurrentUser();
    const guestToken = user ? null : await getOrCreateGuestToken(false);

    if (!user && !guestToken) {
      return apiOk({ products: [] });
    }

    const entries = await prisma.recentlyViewed.findMany({
      where: {
        ...(user ? { userId: user.id } : { guestToken: guestToken! }),
        ...(excludeId ? { productId: { not: excludeId } } : {}),
        product: { isActive: true },
      },
      orderBy: { viewedAt: "desc" },
      take: 8,
      include: {
        product: {
          include: PRODUCT_CARD_INCLUDE,
        },
      },
    });

    return apiOk({
      products: entries.map((e) => serializeProduct(e.product)),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { productId } = viewSchema.parse(body);

    const user = await getCurrentUser();
    const guestToken = user ? null : await getOrCreateGuestToken(true);

    if (user) {
      await prisma.recentlyViewed.upsert({
        where: {
          userId_productId: { userId: user.id, productId },
        },
        create: { userId: user.id, productId, viewedAt: new Date() },
        update: { viewedAt: new Date() },
      });
    } else if (guestToken) {
      await prisma.recentlyViewed.upsert({
        where: {
          guestToken_productId: { guestToken, productId },
        },
        create: { guestToken, productId, viewedAt: new Date() },
        update: { viewedAt: new Date() },
      });
    }

    return apiOk({ recorded: true });
  } catch (error) {
    return handleApiError(error);
  }
}
