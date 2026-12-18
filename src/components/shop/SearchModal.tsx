"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Search, X } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import type { SerializedProduct } from "@/lib/catalog";
import { formatPrice, resolveUnitPrice } from "@/lib/currency";

const QUICK_SUGGESTIONS = [
  "Bouclé Sofa",
  "Solid Oak",
  "Platform Bed",
  "Dining Table",
  "Travertine Lamp",
  "Office Chair",
];

export function SearchModal() {
  const { isSearchOpen, setIsSearchOpen, currency } = useStore();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SerializedProduct[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isSearchOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsSearchOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isSearchOpen, setIsSearchOpen]);

  useEffect(() => {
    if (!isSearchOpen) return;
    const trimmed = query.trim();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/products?q=${encodeURIComponent(trimmed)}&limit=6&currency=${currency}`
        );
        if (res.ok) {
          const data = (await res.json()) as { products: SerializedProduct[] };
          setResults(data.products ?? []);
        }
      } catch {
        // Ignore
      } finally {
        setLoading(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query, isSearchOpen, currency]);

  return (
    <AnimatePresence>
      {isSearchOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSearchOpen(false)}
            className="fixed inset-0 z-[75] bg-[#242424]/50 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.25 }}
            role="dialog"
            aria-modal="true"
            aria-label="Search catalog"
            className="fixed inset-x-0 top-0 z-[85] border-b border-[#E3DCD0] bg-[#F8F6F1] shadow-2xl"
          >
            <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
              <div className="flex items-center gap-3 border-b border-[#242424] pb-3">
                <Search className="h-5 w-5 text-[#A77B52]" />
                <input
                  autoFocus
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search sofas, solid European oak tables, travertine lighting..."
                  className="w-full bg-transparent text-base text-[#242424] placeholder:text-[#77736E] focus:outline-none sm:text-lg"
                />
                <button
                  type="button"
                  onClick={() => setIsSearchOpen(false)}
                  aria-label="Close search"
                  className="p-1.5 text-[#77736E] hover:text-[#242424]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Suggestions */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-[11px] uppercase tracking-[0.16em] text-[#77736E]">
                  Popular:
                </span>
                {QUICK_SUGGESTIONS.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="border border-[#E3DCD0] bg-[#FFFFFF] px-3 py-1 text-xs text-[#242424] transition-colors hover:border-[#A77B52] hover:text-[#A77B52]"
                  >
                    {term}
                  </button>
                ))}
              </div>

              {/* Results */}
              <div className="mt-6">
                {loading ? (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    {[1, 2, 3].map((n) => (
                      <div
                        key={n}
                        className="h-24 animate-pulse border border-[#E3DCD0] bg-[#EFE9DE]"
                      />
                    ))}
                  </div>
                ) : results.length === 0 ? (
                  <p className="py-6 text-sm text-[#77736E]">
                    No furniture pieces matched &ldquo;{query}&rdquo;. Try searching by
                    material (oak, bouclé, walnut, travertine) or room.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {results.map((product) => {
                      const img =
                        product.images[0]?.url || "/images/cat-sofas.jpg";
                      const pricing = resolveUnitPrice(product, null, currency);
                      return (
                        <Link
                          key={product.id}
                          href={`/products/${product.slug}`}
                          onClick={() => setIsSearchOpen(false)}
                          className="flex items-center gap-3.5 border border-[#E3DCD0] bg-[#FFFFFF] p-2.5 transition-colors hover:border-[#A77B52]"
                        >
                          <div className="relative h-20 w-16 shrink-0 overflow-hidden bg-[#EFE9DE]">
                            <Image
                              src={img}
                              alt={product.name}
                              fill
                              sizes="64px"
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[10px] uppercase tracking-[0.14em] text-[#77736E]">
                              {product.category.name}
                            </p>
                            <p className="truncate font-editorial text-lg font-medium text-[#242424]">
                              {product.name}
                            </p>
                            <p className="text-xs font-semibold text-[#A77B52]">
                              {formatPrice(pricing.price, currency)}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}

                <div className="mt-5 flex justify-end">
                  <Link
                    href={
                      query.trim()
                        ? `/shop?q=${encodeURIComponent(query.trim())}`
                        : "/shop"
                    }
                    onClick={() => setIsSearchOpen(false)}
                    className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#242424] hover:text-[#A77B52]"
                  >
                    View all matching pieces
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
