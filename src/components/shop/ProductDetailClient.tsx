"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Check,
  Heart,
  Minus,
  Plus,
  Scale,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  ZoomIn,
  X,
} from "lucide-react";
import type { SerializedProduct } from "@/lib/catalog";
import { formatPrice, resolveUnitPrice } from "@/lib/currency";
import { useStore } from "@/components/providers/StoreProvider";
import { ProductCard } from "./ProductCard";

export interface ProductReviewItem {
  id: string;
  rating: number;
  title: string;
  comment: string;
  isVerifiedPurchase: boolean;
  authorName: string;
  createdAt: string;
}

export function ProductDetailClient({
  product,
  initialReviews,
  relatedProducts,
}: {
  product: SerializedProduct;
  initialReviews: ProductReviewItem[];
  relatedProducts: SerializedProduct[];
}) {
  const {
    user,
    currency,
    wishlistIds,
    compareList,
    addToCart,
    toggleWishlist,
    toggleCompare,
    showToast,
  } = useStore();

  const defaultVariant =
    product.variants.find((v) => v.isDefault) ?? product.variants[0] ?? null;

  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    defaultVariant?.id ?? null
  );
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);

  const [reviews, setReviews] = useState<ProductReviewItem[]>(initialReviews);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const [recentViewed, setRecentViewed] = useState<SerializedProduct[]>([]);

  useEffect(() => {
    void fetch("/api/recent-views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: product.id }),
    })
      .then(() =>
        fetch(`/api/recent-views?excludeId=${encodeURIComponent(product.id)}`)
      )
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { products?: SerializedProduct[] } | null) => {
        if (data?.products) setRecentViewed(data.products.slice(0, 4));
      })
      .catch(() => {});
  }, [product.id]);

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? null;
  const pricing = resolveUnitPrice(product, activeVariant, currency);
  const availableStock = activeVariant
    ? activeVariant.stockQuantity
    : product.stockQuantity;

  const galleryImages = product.images.length
    ? product.images
    : [
        {
          id: "fallback",
          url: "/images/cat-sofas.jpg",
          altText: product.name,
          sortOrder: 0,
          isPrimary: true,
        },
      ];

  const displayedImageUrl =
    activeVariant?.imageUrl && activeImageIndex === 0
      ? activeVariant.imageUrl
      : galleryImages[activeImageIndex]?.url || galleryImages[0].url;

  const isSaved = wishlistIds.has(product.id);
  const isCompared = compareList.some((p) => p.id === product.id);

  async function handleAddToBag() {
    if (availableStock <= 0 || adding) return;
    setAdding(true);
    await addToCart(product.id, activeVariant?.id ?? null, quantity, true);
    setAdding(false);
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      showToast("Please sign in to publish a review.", "info");
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          rating: reviewRating,
          title: reviewTitle,
          comment: reviewComment,
        }),
      });
      const data = (await res.json()) as {
        review?: ProductReviewItem;
        error?: string;
      };
      if (!res.ok || !data.review) {
        showToast(data.error || "Unable to submit review.", "error");
        return;
      }
      setReviews((prev) => [
        data.review!,
        ...prev.filter((r) => r.authorName !== data.review!.authorName),
      ]);
      setReviewTitle("");
      setReviewComment("");
      showToast("Thank you. Your review has been published.", "success");
    } catch {
      showToast("Network error while submitting review.", "error");
    } finally {
      setSubmittingReview(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-14">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-8 flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.14em] text-[#77736E]"
      >
        <Link href="/" className="hover:text-[#242424]">
          Home
        </Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-[#242424]">
          Shop
        </Link>
        <span>/</span>
        <Link
          href={`/shop?category=${encodeURIComponent(product.category.slug)}`}
          className="hover:text-[#242424]"
        >
          {product.category.name}
        </Link>
        <span>/</span>
        <span className="text-[#242424]">{product.name}</span>
      </nav>

      {/* Main Split */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
        {/* Left: Gallery */}
        <div className="lg:col-span-7">
          <div className="group relative aspect-[4/5] w-full overflow-hidden border border-[#E3DCD0] bg-[#EFE9DE]">
            <Image
              src={displayedImageUrl}
              alt={galleryImages[activeImageIndex]?.altText || product.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 58vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="Zoom image"
              className="absolute bottom-4 right-4 flex items-center gap-1.5 border border-[#E3DCD0] bg-[#FFFFFF]/90 px-3.5 py-2 text-xs font-medium text-[#242424] transition-colors hover:bg-[#242424] hover:text-white"
            >
              <ZoomIn className="h-3.5 w-3.5" />
              Zoom
            </button>
          </div>

          {galleryImages.length > 1 && (
            <div className="mt-4 grid grid-cols-4 gap-3">
              {galleryImages.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImageIndex(idx)}
                  className={`relative aspect-[4/5] overflow-hidden border transition-all ${
                    activeImageIndex === idx
                      ? "border-[#242424] ring-1 ring-[#242424]"
                      : "border-[#E3DCD0] opacity-75 hover:opacity-100"
                  }`}
                >
                  <Image
                    src={img.url}
                    alt={img.altText}
                    fill
                    sizes="160px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Info & Controls */}
        <div className="lg:col-span-5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A77B52]">
              {product.category.name}
              {product.collectionTag ? ` · ${product.collectionTag}` : ""}
            </span>
            <span className="text-xs text-[#77736E]">
              SKU: {activeVariant?.sku ?? product.sku}
            </span>
          </div>

          <h1 className="mt-2 font-editorial text-4xl font-medium leading-tight text-[#242424] sm:text-5xl">
            {product.name}
          </h1>

          {/* Rating & Price */}
          <div className="mt-4 flex flex-wrap items-center gap-4 border-b border-[#E3DCD0] pb-5">
            <div className="flex items-baseline gap-2.5">
              <span className="text-2xl font-semibold text-[#242424]">
                {formatPrice(pricing.price, currency)}
              </span>
              {pricing.compareAtPrice !== null && (
                <span className="text-base text-[#77736E] line-through">
                  {formatPrice(pricing.compareAtPrice, currency)}
                </span>
              )}
              {pricing.discountPercent && (
                <span className="bg-[#A77B52] px-2 py-0.5 text-[11px] font-semibold text-white">
                  Save {pricing.discountPercent}%
                </span>
              )}
            </div>

            {product.reviewCount > 0 && (
              <a
                href="#reviews"
                className="ml-auto flex items-center gap-1.5 text-xs text-[#242424] hover:text-[#A77B52]"
              >
                <Star className="h-3.5 w-3.5 fill-[#A77B52] text-[#A77B52]" />
                <span className="font-semibold">
                  {product.ratingAverage.toFixed(1)}
                </span>
                <span className="text-[#77736E]">
                  ({product.reviewCount} reviews)
                </span>
              </a>
            )}
          </div>

          <p className="mt-5 text-sm leading-relaxed text-[#77736E]">
            {product.description}
          </p>

          {/* Variants */}
          {product.variants.length > 0 && (
            <div className="mt-6">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#242424]">
                Available Finishes:{" "}
                <span className="font-normal text-[#77736E]">
                  {activeVariant?.name}
                </span>
              </p>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {product.variants.map((variant) => {
                  const selected = variant.id === activeVariant?.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => {
                        setSelectedVariantId(variant.id);
                        setActiveImageIndex(0);
                      }}
                      className={`flex items-center gap-2 border px-3.5 py-2 text-xs transition-colors ${
                        selected
                          ? "border-[#242424] bg-[#FFFFFF] font-semibold text-[#242424]"
                          : "border-[#E3DCD0] bg-transparent text-[#77736E] hover:border-[#A77B52]"
                      }`}
                    >
                      <span
                        style={{ backgroundColor: variant.colorHex }}
                        className="h-3.5 w-3.5 rounded-full border border-[#242424]/25"
                      />
                      {variant.colorName}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Stock & Actions */}
          <div className="mt-6 space-y-4">
            <div className="flex items-center gap-2 text-xs font-medium">
              <Check
                className={`h-4 w-4 ${
                  availableStock > 0 ? "text-[#A77B52]" : "text-red-700"
                }`}
              />
              {availableStock > 0 ? (
                <span className="text-[#242424]">
                  In Stock — {availableStock} available for dispatch within{" "}
                  {product.leadTimeDays} business days
                </span>
              ) : (
                <span className="text-red-700">
                  Currently Out of Stock
                </span>
              )}
            </div>

            <div className="flex gap-3">
              <div className="flex items-center border border-[#E3DCD0] bg-[#FFFFFF]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="px-3.5 py-3.5 hover:bg-[#EFE9DE]"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-10 text-center text-sm font-medium">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) =>
                      Math.min(Math.max(1, availableStock), q + 1)
                    )
                  }
                  aria-label="Increase quantity"
                  className="px-3.5 py-3.5 hover:bg-[#EFE9DE]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                disabled={availableStock <= 0 || adding}
                onClick={handleAddToBag}
                className="flex flex-1 items-center justify-center gap-2 bg-[#242424] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white transition-colors hover:bg-[#A77B52] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ShoppingBag className="h-4 w-4" />
                {adding
                  ? "Adding..."
                  : availableStock > 0
                    ? "Add to Shopping Bag"
                    : "Sold Out"}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => void toggleWishlist(product.id)}
                className={`flex items-center justify-center gap-2 border py-3 text-xs font-semibold uppercase tracking-[0.14em] transition-colors ${
                  isSaved
                    ? "border-[#A77B52] bg-[#A77B52] text-white"
                    : "border-[#E3DCD0] bg-[#FFFFFF] text-[#242424] hover:border-[#242424]"
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${isSaved ? "fill-current" : ""}`} />
                {isSaved ? "Saved in Wishlist" : "Save to Wishlist"}
              </button>

              <button
                type="button"
                onClick={() => toggleCompare(product)}
                className={`flex items-center justify-center gap-2 border py-3 text-xs font-semibold uppercase tracking-[0.14em] transition-colors ${
                  isCompared
                    ? "border-[#242424] bg-[#242424] text-white"
                    : "border-[#E3DCD0] bg-[#FFFFFF] text-[#242424] hover:border-[#242424]"
                }`}
              >
                <Scale className="h-3.5 w-3.5" />
                {isCompared ? "In Comparison" : "Compare Piece"}
              </button>
            </div>
          </div>

          {/* Delivery & Craft Assurance */}
          <div className="mt-8 space-y-3 border border-[#E3DCD0] bg-[#FFFFFF] p-5 text-xs">
            <div className="flex items-start gap-3">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#A77B52]" />
              <div>
                <p className="font-semibold text-[#242424]">
                  Delivery &amp; White-Glove Placement
                </p>
                <p className="mt-1 leading-relaxed text-[#77736E]">
                  {product.deliveryInfo}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 border-t border-[#E3DCD0] pt-3">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#A77B52]" />
              <div>
                <p className="font-semibold text-[#242424]">
                  5-Year Structural Joinery Guarantee
                </p>
                <p className="mt-1 text-[#77736E]">
                  Crafted with sustainably harvested solid hardwood and tested
                  upholstery.
                </p>
              </div>
            </div>
          </div>

          {/* Specifications */}
          <div className="mt-8 border-t border-[#E3DCD0] pt-6">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#242424]">
              Materials &amp; Specifications
            </h2>
            <dl className="mt-4 divide-y divide-[#E3DCD0] text-sm">
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#77736E]">Dimensions (W × D × H)</dt>
                <dd className="text-right font-medium text-[#242424]">
                  {product.dimensions.summary}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#77736E]">Materials</dt>
                <dd className="text-right font-medium text-[#242424]">
                  {product.materials.join(", ")}
                </dd>
              </div>
              {Object.entries(product.specifications).map(([key, val]) => (
                <div key={key} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-[#77736E]">{key}</dt>
                  <dd className="text-right font-medium text-[#242424]">
                    {val}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section
        id="reviews"
        className="mt-20 border-t border-[#E3DCD0] pt-14"
      >
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A77B52]">
              Client Perspectives
            </p>
            <h2 className="mt-2 font-editorial text-3xl text-[#242424]">
              Reviews ({reviews.length})
            </h2>
            <p className="mt-2 text-sm text-[#77736E]">
              Share your experience living with the {product.name}.
            </p>

            <form
              onSubmit={handleReviewSubmit}
              className="mt-6 space-y-4 border border-[#E3DCD0] bg-[#FFFFFF] p-6"
            >
              <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#242424]">
                Write a Review
              </h3>
              <div>
                <label className="block text-xs text-[#77736E]">Rating</label>
                <div className="mt-1.5 flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setReviewRating(num)}
                      aria-label={`Rate ${num} stars`}
                      className="p-1"
                    >
                      <Star
                        className={`h-5 w-5 ${
                          num <= reviewRating
                            ? "fill-[#A77B52] text-[#A77B52]"
                            : "text-[#E3DCD0]"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <input
                  type="text"
                  required
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="Headline (e.g. Extraordinary timber finish)"
                  className="w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3.5 py-2.5 text-sm focus:border-[#A77B52] focus:outline-none"
                />
              </div>
              <div>
                <textarea
                  rows={3}
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Describe craftsmanship, comfort, and delivery..."
                  className="w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3.5 py-2.5 text-sm focus:border-[#A77B52] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={submittingReview}
                className="w-full bg-[#242424] py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-[#A77B52] disabled:opacity-50"
              >
                {submittingReview
                  ? "Publishing..."
                  : user
                    ? "Submit Review"
                    : "Sign In to Review"}
              </button>
            </form>
          </div>

          <div className="space-y-4 lg:col-span-7">
            {reviews.length === 0 ? (
              <div className="border border-[#E3DCD0] bg-[#FFFFFF] p-8 text-sm text-[#77736E]">
                Be the first collector to review this piece.
              </div>
            ) : (
              reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="border border-[#E3DCD0] bg-[#FFFFFF] p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${
                            i < rev.rating
                              ? "fill-[#A77B52] text-[#A77B52]"
                              : "text-[#E3DCD0]"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs text-[#77736E]">
                      {new Date(rev.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h4 className="mt-2 font-editorial text-xl font-medium text-[#242424]">
                    {rev.title}
                  </h4>
                  <p className="mt-2 text-sm leading-relaxed text-[#77736E]">
                    {rev.comment}
                  </p>
                  <p className="mt-3 text-xs font-medium text-[#242424]">
                    {rev.authorName}
                    {rev.isVerifiedPurchase && (
                      <span className="ml-2 text-[#A77B52]">
                        · Verified Collector
                      </span>
                    )}
                  </p>
                </article>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-20 border-t border-[#E3DCD0] pt-14">
          <h2 className="font-editorial text-3xl text-[#242424]">
            Complementary Pieces
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed History */}
      {recentViewed.length > 0 && (
        <section className="mt-16 border-t border-[#E3DCD0] pt-14">
          <h2 className="font-editorial text-3xl text-[#242424]">
            Recently Viewed
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {recentViewed.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Lightbox Zoom Modal */}
      {zoomOpen && (
        <div
          onClick={() => setZoomOpen(false)}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#242424]/85 p-4"
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close zoom"
            className="absolute right-6 top-6 bg-white p-2 text-[#242424]"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="relative h-[85vh] w-full max-w-4xl">
            <Image
              src={displayedImageUrl}
              alt={product.name}
              fill
              sizes="90vw"
              className="object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
