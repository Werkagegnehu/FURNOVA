import React, { Suspense } from "react";
import type { Metadata } from "next";
import { getCatalogFacets, queryCatalogProducts } from "@/lib/catalog";
import { ShopCatalogClient } from "@/components/shop/ShopCatalogClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop Architectural Furniture",
  description:
    "Explore FURNOVA sofas, solid oak beds, sculptural chairs, dining tables, wardrobes, lighting, storage, and ergonomic office furniture.",
};

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const pick = (key: string) =>
    typeof sp[key] === "string" ? (sp[key] as string) : undefined;

  const [initial, facets] = await Promise.all([
    queryCatalogProducts({
      q: pick("q"),
      category: pick("category"),
      room: pick("room"),
      collection: pick("collection"),
      color: pick("color"),
      material: pick("material"),
      inStock: pick("inStock") === "true",
      minRating: pick("minRating") ? Number(pick("minRating")) : undefined,
      sort:
        (pick("sort") as
          | "featured"
          | "newest"
          | "price-asc"
          | "price-desc"
          | "rating"
          | "bestseller") ?? "featured",
      page: pick("page") ? Number(pick("page")) : 1,
      limit: 12,
    }),
    getCatalogFacets(),
  ]);

  const searchKey = JSON.stringify(sp);

  return (
    <Suspense fallback={<div className="p-16 text-center text-sm">Loading catalog...</div>}>
      <ShopCatalogClient
        key={searchKey}
        initialProducts={initial.products}
        initialTotal={initial.pagination.total}
        initialTotalPages={initial.pagination.totalPages}
        facets={facets}
      />
    </Suspense>
  );
}
