import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { PRODUCT_CARD_INCLUDE, serializeProduct } from "@/lib/catalog";
import { productUpsertSchema } from "@/lib/validation";
import { slugify } from "@/lib/utils";
import {
  apiError,
  apiOk,
  handleApiError,
  requireAdminUser,
} from "@/lib/api-helpers";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdminUser();
    if (auth.error) return auth.error;
    const { id } = await context.params;

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return apiError("Product not found.", 404);
    }

    const body = await req.json();
    const parsed = productUpsertSchema.parse(body);

    const updated = await prisma.$transaction(async (tx) => {
      await tx.productImage.deleteMany({ where: { productId: id } });
      await tx.productVariant.deleteMany({ where: { productId: id } });

      return tx.product.update({
        where: { id },
        data: {
          name: parsed.name,
          slug: parsed.slug ? slugify(parsed.slug) : existing.slug,
          sku: parsed.sku,
          shortDescription: parsed.shortDescription,
          description: parsed.description,
          categoryId: parsed.categoryId,
          room: parsed.room,
          collectionTag: parsed.collectionTag || null,
          priceETB: parsed.priceETB,
          compareAtPriceETB: parsed.compareAtPriceETB ?? null,
          priceUSD: parsed.priceUSD,
          compareAtPriceUSD: parsed.compareAtPriceUSD ?? null,
          materials: parsed.materials,
          dimensions: parsed.dimensions,
          specifications: parsed.specifications,
          deliveryInfo: parsed.deliveryInfo,
          leadTimeDays: parsed.leadTimeDays,
          stockQuantity: parsed.stockQuantity,
          lowStockThreshold: parsed.lowStockThreshold,
          badge: parsed.badge ?? null,
          isFeatured: parsed.isFeatured,
          isNewArrival: parsed.isNewArrival,
          isBestSeller: parsed.isBestSeller,
          isActive: parsed.isActive,
          images: {
            create: parsed.images.map((img, idx) => ({
              url: img.url,
              cloudinaryPublicId: img.cloudinaryPublicId ?? null,
              altText: img.altText,
              sortOrder: idx,
              isPrimary: img.isPrimary ?? idx === 0,
            })),
          },
          variants: parsed.variants?.length
            ? {
                create: parsed.variants.map((v, idx) => ({
                  name: v.name,
                  colorName: v.colorName,
                  colorHex: v.colorHex,
                  material: v.material,
                  sku: v.sku,
                  priceDeltaETB: v.priceDeltaETB,
                  priceDeltaUSD: v.priceDeltaUSD,
                  stockQuantity: v.stockQuantity,
                  imageUrl: v.imageUrl || null,
                  isDefault: v.isDefault ?? idx === 0,
                })),
              }
            : undefined,
        },
        include: PRODUCT_CARD_INCLUDE,
      });
    });

    return apiOk({ product: serializeProduct(updated) });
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

    const orderItemCount = await prisma.orderItem.count({
      where: { productId: id },
    });

    if (orderItemCount > 0) {
      await prisma.product.update({
        where: { id },
        data: { isActive: false },
      });
      return apiOk({
        archived: true,
        message: "Product archived because it has existing order history.",
      });
    }

    await prisma.product.delete({ where: { id } });
    return apiOk({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
