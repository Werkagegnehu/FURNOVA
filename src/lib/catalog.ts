import { prisma } from "./prisma";
import { toNumber } from "./utils";
import type { Prisma, RoomType } from "@prisma/client";

export interface SerializedProductImage {
  id: string;
  url: string;
  altText: string;
  sortOrder: number;
  isPrimary: boolean;
}

export interface SerializedProductVariant {
  id: string;
  name: string;
  colorName: string;
  colorHex: string;
  material: string;
  sku: string;
  priceDeltaETB: number;
  priceDeltaUSD: number;
  stockQuantity: number;
  imageUrl: string | null;
  isDefault: boolean;
}

export interface SerializedProduct {
  id: string;
  name: string;
  slug: string;
  sku: string;
  shortDescription: string;
  description: string;
  categoryId: string;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  room: RoomType;
  collectionTag: string | null;
  priceETB: number;
  compareAtPriceETB: number | null;
  priceUSD: number;
  compareAtPriceUSD: number | null;
  materials: string[];
  dimensions: {
    widthCm: number;
    depthCm: number;
    heightCm: number;
    weightKg?: number;
    summary: string;
  };
  specifications: Record<string, string>;
  deliveryInfo: string;
  leadTimeDays: number;
  stockQuantity: number;
  lowStockThreshold: number;
  ratingAverage: number;
  reviewCount: number;
  badge: string | null;
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  isActive: boolean;
  images: SerializedProductImage[];
  variants: SerializedProductVariant[];
  createdAt: string;
}

export const PRODUCT_CARD_INCLUDE = {
  category: {
    select: {
      id: true,
      name: true,
      slug: true,
    },
  },
  images: {
    orderBy: [{ isPrimary: "desc" as const }, { sortOrder: "asc" as const }],
  },
  variants: {
    orderBy: [{ isDefault: "desc" as const }, { createdAt: "asc" as const }],
  },
};

type ProductWithRelations = Prisma.ProductGetPayload<{
  include: typeof PRODUCT_CARD_INCLUDE;
}>;

export function serializeProduct(product: ProductWithRelations): SerializedProduct {
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    sku: product.sku,
    shortDescription: product.shortDescription,
    description: product.description,
    categoryId: product.categoryId,
    category: product.category,
    room: product.room,
    collectionTag: product.collectionTag,
    priceETB: toNumber(product.priceETB),
    compareAtPriceETB:
      product.compareAtPriceETB != null
        ? toNumber(product.compareAtPriceETB)
        : null,
    priceUSD: toNumber(product.priceUSD),
    compareAtPriceUSD:
      product.compareAtPriceUSD != null
        ? toNumber(product.compareAtPriceUSD)
        : null,
    materials: product.materials,
    dimensions: product.dimensions as SerializedProduct["dimensions"],
    specifications: (product.specifications ?? {}) as Record<string, string>,
    deliveryInfo: product.deliveryInfo,
    leadTimeDays: product.leadTimeDays,
    stockQuantity: product.stockQuantity,
    lowStockThreshold: product.lowStockThreshold,
    ratingAverage: product.ratingAverage,
    reviewCount: product.reviewCount,
    badge: product.badge,
    isFeatured: product.isFeatured,
    isNewArrival: product.isNewArrival,
    isBestSeller: product.isBestSeller,
    isActive: product.isActive,
    images: product.images.map((img) => ({
      id: img.id,
      url: img.url,
      altText: img.altText,
      sortOrder: img.sortOrder,
      isPrimary: img.isPrimary,
    })),
    variants: product.variants.map((variant) => ({
      id: variant.id,
      name: variant.name,
      colorName: variant.colorName,
      colorHex: variant.colorHex,
      material: variant.material,
      sku: variant.sku,
      priceDeltaETB: toNumber(variant.priceDeltaETB),
      priceDeltaUSD: toNumber(variant.priceDeltaUSD),
      stockQuantity: variant.stockQuantity,
      imageUrl: variant.imageUrl,
      isDefault: variant.isDefault,
    })),
    createdAt: product.createdAt.toISOString(),
  };
}

export interface ProductFilterInput {
  q?: string;
  category?: string;
  room?: string;
  collection?: string;
  color?: string;
  material?: string;
  minPrice?: number;
  maxPrice?: number;
  currency?: "ETB" | "USD";
  inStock?: boolean;
  minRating?: number;
  sort?: "featured" | "newest" | "price-asc" | "price-desc" | "rating" | "bestseller";
  page?: number;
  limit?: number;
}

const ROOM_SLUG_MAP: Record<string, RoomType> = {
  "living-room": "LIVING_ROOM",
  LIVING_ROOM: "LIVING_ROOM",
  bedroom: "BEDROOM",
  BEDROOM: "BEDROOM",
  dining: "DINING",
  DINING: "DINING",
  office: "OFFICE",
  OFFICE: "OFFICE",
  lighting: "LIGHTING_ACCENTS",
  LIGHTING_ACCENTS: "LIGHTING_ACCENTS",
};

export async function queryCatalogProducts(filters: ProductFilterInput) {
  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.min(48, Math.max(1, filters.limit ?? 12));
  const skip = (page - 1) * limit;

  const where: Prisma.ProductWhereInput = {
    isActive: true,
  };

  if (filters.q && filters.q.trim().length > 0) {
    const term = filters.q.trim();
    where.OR = [
      { name: { contains: term, mode: "insensitive" } },
      { shortDescription: { contains: term, mode: "insensitive" } },
      { description: { contains: term, mode: "insensitive" } },
      { collectionTag: { contains: term, mode: "insensitive" } },
      { sku: { contains: term, mode: "insensitive" } },
      { category: { name: { contains: term, mode: "insensitive" } } },
    ];
  }

  if (filters.category && filters.category !== "all") {
    where.category = { slug: filters.category };
  }

  if (filters.room && ROOM_SLUG_MAP[filters.room]) {
    where.room = ROOM_SLUG_MAP[filters.room];
  }

  if (filters.collection) {
    where.collectionTag = { equals: filters.collection, mode: "insensitive" };
  }

  if (filters.color) {
    where.variants = {
      some: {
        colorName: { equals: filters.color, mode: "insensitive" },
      },
    };
  }

  if (filters.material) {
    where.materials = { has: filters.material };
  }

  if (filters.inStock) {
    where.stockQuantity = { gt: 0 };
  }

  if (filters.minRating && filters.minRating > 0) {
    where.ratingAverage = { gte: filters.minRating };
  }

  const priceField = filters.currency === "USD" ? "priceUSD" : "priceETB";
  if (filters.minPrice != null || filters.maxPrice != null) {
    where[priceField] = {
      ...(filters.minPrice != null ? { gte: filters.minPrice } : {}),
      ...(filters.maxPrice != null ? { lte: filters.maxPrice } : {}),
    };
  }

  let orderBy: Prisma.ProductOrderByWithRelationInput[] = [
    { isFeatured: "desc" },
    { createdAt: "desc" },
  ];

  switch (filters.sort) {
    case "newest":
      orderBy = [{ isNewArrival: "desc" }, { createdAt: "desc" }];
      break;
    case "price-asc":
      orderBy = [{ [priceField]: "asc" }];
      break;
    case "price-desc":
      orderBy = [{ [priceField]: "desc" }];
      break;
    case "rating":
      orderBy = [{ ratingAverage: "desc" }, { reviewCount: "desc" }];
      break;
    case "bestseller":
      orderBy = [{ isBestSeller: "desc" }, { ratingAverage: "desc" }];
      break;
  }

  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: PRODUCT_CARD_INCLUDE,
      orderBy,
      skip,
      take: limit,
    }),
  ]);

  return {
    products: products.map(serializeProduct),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getCatalogFacets() {
  const [categories, variants, products] = await Promise.all([
    prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        _count: {
          select: { products: { where: { isActive: true } } },
        },
      },
    }),
    prisma.productVariant.findMany({
      where: { product: { isActive: true } },
      select: { colorName: true, colorHex: true },
      distinct: ["colorName"],
    }),
    prisma.product.findMany({
      where: { isActive: true },
      select: { materials: true, collectionTag: true, priceETB: true, priceUSD: true },
    }),
  ]);

  const materialSet = new Set<string>();
  const collectionSet = new Set<string>();
  let maxETB = 0;
  let maxUSD = 0;

  for (const p of products) {
    for (const mat of p.materials) materialSet.add(mat);
    if (p.collectionTag) collectionSet.add(p.collectionTag);
    const etb = toNumber(p.priceETB);
    const usd = toNumber(p.priceUSD);
    if (etb > maxETB) maxETB = etb;
    if (usd > maxUSD) maxUSD = usd;
  }

  return {
    categories: categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      imageUrl: cat.imageUrl,
      productCount: cat._count.products,
    })),
    colors: variants,
    materials: Array.from(materialSet).sort(),
    collections: Array.from(collectionSet).sort(),
    maxPriceETB: maxETB || 250000,
    maxPriceUSD: maxUSD || 2500,
  };
}
