"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Eye, Heart, Scale, ShoppingBag, Star } from "lucide-react";
import type { SerializedProduct } from "@/lib/catalog";
import { formatPrice, resolveUnitPrice } from "@/lib/currency";
import { useStore } from "@/components/providers/StoreProvider";

export function ProductCard({ product }: { product: SerializedProduct }) {
  const {
    currency,
    wishlistIds,
    compareList,
    addToCart,
    toggleWishlist,
    toggleCompare,
    setQuickViewProduct,
  } = useStore();
  const [adding, setAdding] = useState(false);

  const defaultVariant =
    product.variants.find((v) => v.isDefault) ?? product.variants[0] ?? null;
  const pricing = resolveUnitPrice(product, defaultVariant, currency);

  const primaryImage =
    product.images.find((i) => i.isPrimary)?.url ||
    product.images[0]?.url ||
    "/images/cat-sofas.jpg";
  const secondaryImage = product.images[1]?.url || null;

  const isSaved = wishlistIds.has(product.id);
  const isCompared = compareList.some((p) => p.id === product.id);
  const inStock = product.stockQuantity > 0;

  async function handleQuickAdd(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!inStock || adding) return;
    setAdding(true);
    await addToCart(product.id, defaultVariant?.id ?? null, 1, true);
    setAdding(false);
  }

  return (
    <article className="group flex flex-col border border-[#E3DCD0] bg-[#FFFFFF] transition-all duration-300 hover:border-[#A77B52]/50 hover:shadow-[0_14px_38px_rgba(36,36,36,0.06)]">
      {/* Image Frame */}
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#EFE9DE]">
        <Link href={`/products/${product.slug}`} className="block h-full w-full">
          <Image
            src={primaryImage}
            alt={product.images[0]?.altText || product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className={`object-cover transition-all duration-700 ease-out ${
              secondaryImage
                ? "group-hover:scale-105 group-hover:opacity-0"
                : "group-hover:scale-105"
            }`}
          />
          {secondaryImage && (
            <Image
              src={secondaryImage}
              alt={`${product.name} alternate view`}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              className="object-cover opacity-0 transition-all duration-700 ease-out group-hover:scale-105 group-hover:opacity-100"
            />
          )}
        </Link>

        {/* Top Left Badges */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1.5">
          {product.badge && (
            <span className="bg-[#242424] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#FFFFFF]">
              {product.badge}
            </span>
          )}
          {pricing.discountPercent && (
            <span className="bg-[#A77B52] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#FFFFFF]">
              -{pricing.discountPercent}%
            </span>
          )}
          {!inStock && (
            <span className="bg-[#EFE9DE] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#77736E]">
              Sold Out
            </span>
          )}
        </div>

        {/* Top Right Action Rail */}
        <div className="absolute right-3 top-3 flex flex-col gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              void toggleWishlist(product.id);
            }}
            aria-label={isSaved ? "Remove from wishlist" : "Add to wishlist"}
            className={`flex h-9 w-9 items-center justify-center border transition-colors ${
              isSaved
                ? "border-[#A77B52] bg-[#A77B52] text-white"
                : "border-[#E3DCD0] bg-[#FFFFFF]/90 text-[#242424] hover:bg-[#242424] hover:text-white"
            }`}
          >
            <Heart className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`} />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              setQuickViewProduct(product);
            }}
            aria-label="Quick view product"
            className="flex h-9 w-9 items-center justify-center border border-[#E3DCD0] bg-[#FFFFFF]/90 text-[#242424] transition-colors hover:bg-[#242424] hover:text-white"
          >
            <Eye className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              toggleCompare(product);
            }}
            aria-label="Compare furniture piece"
            className={`flex h-9 w-9 items-center justify-center border transition-colors ${
              isCompared
                ? "border-[#242424] bg-[#242424] text-white"
                : "border-[#E3DCD0] bg-[#FFFFFF]/90 text-[#242424] hover:bg-[#242424] hover:text-white"
            }`}
          >
            <Scale className="h-4 w-4" />
          </button>
        </div>

        {/* Bottom Quick Add */}
        <div className="absolute inset-x-3 bottom-3 translate-y-2 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <button
            type="button"
            disabled={!inStock || adding}
            onClick={handleQuickAdd}
            className="flex w-full items-center justify-center gap-2 bg-[#242424]/95 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#FFFFFF] backdrop-blur-sm transition-colors hover:bg-[#A77B52] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            {adding ? "Adding..." : inStock ? "Add to Bag" : "Out of Stock"}
          </button>
        </div>
      </div>

      {/* Product Body */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.14em] text-[#77736E]">
            <span>{product.category.name}</span>
            {product.reviewCount > 0 && (
              <span className="inline-flex items-center gap-1 text-[#242424]">
                <Star className="h-3 w-3 fill-[#A77B52] text-[#A77B52]" />
                {product.ratingAverage.toFixed(1)}
                <span className="text-[#77736E]">({product.reviewCount})</span>
              </span>
            )}
          </div>

          <Link
            href={`/products/${product.slug}`}
            className="mt-1.5 block font-editorial text-xl font-medium leading-snug text-[#242424] transition-colors hover:text-[#A77B52]"
          >
            {product.name}
          </Link>

          {product.variants.length > 0 && (
            <div className="mt-2.5 flex items-center gap-1.5">
              {product.variants.slice(0, 4).map((variant) => (
                <span
                  key={variant.id}
                  title={variant.colorName}
                  style={{ backgroundColor: variant.colorHex }}
                  className="h-3.5 w-3.5 rounded-full border border-[#242424]/20"
                />
              ))}
              {product.variants.length > 4 && (
                <span className="text-[11px] text-[#77736E]">
                  +{product.variants.length - 4}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="mt-4 flex items-baseline justify-between gap-2 border-t border-[#E3DCD0]/70 pt-3">
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-semibold tracking-wide text-[#242424]">
              {formatPrice(pricing.price, currency)}
            </span>
            {pricing.compareAtPrice !== null && (
              <span className="text-xs text-[#77736E] line-through">
                {formatPrice(pricing.compareAtPrice, currency)}
              </span>
            )}
          </div>
          <button
            type="button"
            disabled={!inStock || adding}
            onClick={handleQuickAdd}
            className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#A77B52] transition-colors hover:text-[#242424] lg:hidden"
          >
            {inStock ? "+ Add" : "Unavailable"}
          </button>
        </div>
      </div>
    </article>
  );
}
