import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { PRODUCT_CARD_INCLUDE, serializeProduct } from "@/lib/catalog";
import { productUpsertSchema } from "@/lib/validation";
import { slugify } from "@/lib/utils";
import { apiOk, handleApiError, requireAdminUser } from "@/lib/api-helpers";

export async function GET() {
  try {
    const auth = await requireAdminUser();
    if (auth.error) return auth.error;

    const products = await prisma.product.findMany({
      include: PRODUCT_CARD_INCLUDE,
      orderBy: { createdAt: "desc" },
    });

    return apiOk({ products: products.map(serializeProduct) });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAdminUser();
    if (auth.error) return auth.error;

    const body = await req.json();
    const parsed = productUpsertSchema.parse(body);

    const baseSlug = slugify(parsed.slug || parsed.name);
    const existingSlug = await prisma.product.findUnique({
      where: { slug: baseSlug },
      select: { id: true },
    });
    const finalSlug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const created = await prisma.product.create({
      data: {
        name: parsed.name,
        slug: finalSlug,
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

    return apiOk({ product: serializeProduct(created) }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
