import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { PRODUCT_CARD_INCLUDE, serializeProduct } from "@/lib/catalog";
import { ProductDetailClient } from "@/components/shop/ProductDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await prisma.product.findFirst({
    where: { slug, isActive: true },
    include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } },
  });

  if (!product) {
    return { title: "Piece Not Found" };
  }

  return {
    title: product.name,
    description: product.shortDescription,
    openGraph: {
      title: `${product.name} | FURNOVA`,
      description: product.shortDescription,
      images: product.images[0]?.url ? [product.images[0].url] : undefined,
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const product = await prisma.product.findFirst({
    where: { slug, isActive: true },
    include: {
      ...PRODUCT_CARD_INCLUDE,
      reviews: {
        where: { status: "PUBLISHED" },
        orderBy: { createdAt: "desc" },
        include: { user: { select: { name: true } } },
      },
    },
  });

  if (!product) {
    notFound();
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

  const serialized = serializeProduct(product);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: serialized.name,
    sku: serialized.sku,
    description: serialized.shortDescription,
    image: serialized.images.map((i) => i.url),
    offers: {
      "@type": "Offer",
      priceCurrency: "ETB",
      price: serialized.priceETB,
      availability:
        serialized.stockQuantity > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProductDetailClient
        product={serialized}
        initialReviews={product.reviews.map((r) => ({
          id: r.id,
          rating: r.rating,
          title: r.title,
          comment: r.comment,
          isVerifiedPurchase: r.isVerifiedPurchase,
          authorName: r.user.name,
          createdAt: r.createdAt.toISOString(),
        }))}
        relatedProducts={related.map(serializeProduct)}
      />
    </>
  );
}
