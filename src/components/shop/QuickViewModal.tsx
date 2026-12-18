"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Minus, Plus, ShoppingBag, Star, X } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import type { SerializedProduct } from "@/lib/catalog";
import { formatPrice, resolveUnitPrice } from "@/lib/currency";

function QuickViewContent({
  product,
  onClose,
}: {
  product: SerializedProduct;
  onClose: () => void;
}) {
  const { currency, addToCart } = useStore();
  const defaultVariant =
    product.variants.find((v) => v.isDefault) ?? product.variants[0] ?? null;
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    defaultVariant?.id ?? null
  );
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? null;
  const pricing = resolveUnitPrice(product, activeVariant, currency);
  const imageUrl =
    activeVariant?.imageUrl ||
    product.images[0]?.url ||
    "/images/cat-sofas.jpg";
  const stock = activeVariant
    ? activeVariant.stockQuantity
    : product.stockQuantity;

  async function handleAdd() {
    if (stock <= 0) return;
    setSubmitting(true);
    const ok = await addToCart(
      product.id,
      activeVariant?.id ?? null,
      quantity,
      true
    );
    setSubmitting(false);
    if (ok) onClose();
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-[80] flex items-center justify-center bg-[#242424]/55 p-4 backdrop-blur-[2px]"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.25 }}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          className="relative grid max-h-[90vh] w-full max-w-4xl grid-cols-1 overflow-y-auto border border-[#E3DCD0] bg-[#F8F6F1] shadow-2xl md:grid-cols-2"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick view"
            className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center border border-[#E3DCD0] bg-[#FFFFFF] text-[#242424] hover:bg-[#242424] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="relative aspect-[4/5] w-full bg-[#EFE9DE]">
            <Image
              src={imageUrl}
              alt={product.name}
              fill
              sizes="(max-width: 768px) 100vw, 450px"
              className="object-cover"
            />
          </div>

          <div className="flex flex-col justify-between p-6 sm:p-8">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#A77B52]">
                {product.category.name}
                {product.collectionTag ? ` · ${product.collectionTag}` : ""}
              </p>
              <h2 className="mt-2 font-editorial text-3xl font-medium text-[#242424]">
                {product.name}
              </h2>

              <div className="mt-2 flex items-center gap-4">
                <span className="text-lg font-semibold text-[#242424]">
                  {formatPrice(pricing.price, currency)}
                </span>
                {pricing.compareAtPrice !== null && (
                  <span className="text-sm text-[#77736E] line-through">
                    {formatPrice(pricing.compareAtPrice, currency)}
                  </span>
                )}
                {product.reviewCount > 0 && (
                  <span className="ml-auto flex items-center gap-1 text-xs text-[#77736E]">
                    <Star className="h-3.5 w-3.5 fill-[#A77B52] text-[#A77B52]" />
                    {product.ratingAverage.toFixed(1)} ({product.reviewCount})
                  </span>
                )}
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#77736E]">
                {product.shortDescription}
              </p>

              {product.variants.length > 0 && (
                <div className="mt-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#242424]">
                    Finish:{" "}
                    <span className="font-normal text-[#77736E]">
                      {activeVariant?.name}
                    </span>
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2.5">
                    {product.variants.map((variant) => {
                      const active = variant.id === activeVariant?.id;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          onClick={() => setSelectedVariantId(variant.id)}
                          className={`flex items-center gap-2 border px-3 py-1.5 text-xs transition-colors ${
                            active
                              ? "border-[#242424] bg-[#FFFFFF] font-medium text-[#242424]"
                              : "border-[#E3DCD0] bg-transparent text-[#77736E] hover:border-[#A77B52]"
                          }`}
                        >
                          <span
                            style={{ backgroundColor: variant.colorHex }}
                            className="h-3 w-3 rounded-full border border-[#242424]/25"
                          />
                          {variant.colorName}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="mt-5 space-y-1.5 border-t border-[#E3DCD0] pt-4 text-xs text-[#77736E]">
                <p>
                  <strong className="text-[#242424]">Dimensions:</strong>{" "}
                  {product.dimensions.summary}
                </p>
                <p>
                  <strong className="text-[#242424]">Materials:</strong>{" "}
                  {product.materials.join(", ")}
                </p>
                <p className="flex items-center gap-1.5 text-[#242424]">
                  <Check className="h-3.5 w-3.5 text-[#A77B52]" />
                  {stock > 0
                    ? `${stock} piece(s) ready in stock`
                    : "Currently made-to-order / out of stock"}
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              <div className="flex gap-3">
                <div className="flex items-center border border-[#E3DCD0] bg-[#FFFFFF]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="px-3 py-3 text-[#242424] hover:bg-[#EFE9DE]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-9 text-center text-sm font-medium">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((q) => Math.min(Math.max(1, stock), q + 1))
                    }
                    aria-label="Increase quantity"
                    className="px-3 py-3 text-[#242424] hover:bg-[#EFE9DE]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={stock <= 0 || submitting}
                  onClick={handleAdd}
                  className="flex flex-1 items-center justify-center gap-2 bg-[#242424] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:bg-[#A77B52] disabled:opacity-50"
                >
                  <ShoppingBag className="h-4 w-4" />
                  {submitting
                    ? "Adding..."
                    : stock > 0
                      ? "Add to Bag"
                      : "Out of Stock"}
                </button>
              </div>

              <Link
                href={`/products/${product.slug}`}
                onClick={onClose}
                className="block border border-[#242424]/25 py-2.5 text-center text-xs font-semibold uppercase tracking-[0.15em] text-[#242424] transition-colors hover:border-[#242424]"
              >
                View Full Specifications &amp; Reviews
              </Link>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export function QuickViewModal() {
  const { quickViewProduct, setQuickViewProduct } = useStore();
  if (!quickViewProduct) return null;
  return (
    <QuickViewContent
      key={quickViewProduct.id}
      product={quickViewProduct}
      onClose={() => setQuickViewProduct(null)}
    />
  );
}
