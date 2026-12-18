"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, Star, X } from "lucide-react";
import type { SerializedProduct } from "@/lib/catalog";
import { useStore } from "@/components/providers/StoreProvider";
import { ProductCard } from "./ProductCard";

interface FacetCategory {
  id: string;
  name: string;
  slug: string;
  productCount: number;
}

interface CatalogFacets {
  categories: FacetCategory[];
  colors: Array<{ colorName: string; colorHex: string }>;
  materials: string[];
  collections: string[];
  maxPriceETB: number;
  maxPriceUSD: number;
}

const ROOM_OPTIONS = [
  { value: "", label: "All Rooms" },
  { value: "living-room", label: "Living Room" },
  { value: "bedroom", label: "Bedroom" },
  { value: "dining", label: "Dining" },
  { value: "office", label: "Office" },
  { value: "lighting", label: "Lighting & Accents" },
];

export function ShopCatalogClient({
  initialProducts,
  initialTotal,
  initialTotalPages,
  facets,
}: {
  initialProducts: SerializedProduct[];
  initialTotal: number;
  initialTotalPages: number;
  facets: CatalogFacets;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { currency } = useStore();

  const [products, setProducts] =
    useState<SerializedProduct[]>(initialProducts);
  const [total, setTotal] = useState(initialTotal);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [loading, setLoading] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [q, setQ] = useState(searchParams.get("q") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [room, setRoom] = useState(searchParams.get("room") || "");
  const [collection, setCollection] = useState(
    searchParams.get("collection") || ""
  );
  const [color, setColor] = useState(searchParams.get("color") || "");
  const [material, setMaterial] = useState(searchParams.get("material") || "");
  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") || "");
  const [inStock, setInStock] = useState(
    searchParams.get("inStock") === "true"
  );
  const [minRating, setMinRating] = useState(
    searchParams.get("minRating") || ""
  );
  const [sort, setSort] = useState(searchParams.get("sort") || "featured");
  const [page, setPage] = useState(Number(searchParams.get("page") || 1));

  const fetchProducts = useCallback(async () => {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (category) params.set("category", category);
    if (room) params.set("room", room);
    if (collection) params.set("collection", collection);
    if (color) params.set("color", color);
    if (material) params.set("material", material);
    if (minPrice) params.set("minPrice", minPrice);
    if (maxPrice) params.set("maxPrice", maxPrice);
    if (inStock) params.set("inStock", "true");
    if (minRating) params.set("minRating", minRating);
    if (sort) params.set("sort", sort);
    params.set("page", String(page));
    params.set("limit", "12");
    params.set("currency", currency);

    setLoading(true);
    try {
      const res = await fetch(`/api/products?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as {
          products: SerializedProduct[];
          pagination: { total: number; totalPages: number };
        };
        setProducts(data.products ?? []);
        setTotal(data.pagination?.total ?? 0);
        setTotalPages(data.pagination?.totalPages ?? 1);
      }
    } finally {
      setLoading(false);
    }
  }, [
    q,
    category,
    room,
    collection,
    color,
    material,
    minPrice,
    maxPrice,
    inStock,
    minRating,
    sort,
    page,
    currency,
  ]);

  const hasMounted = useRef(false);

  useEffect(() => {
    if (!hasMounted.current) {
      hasMounted.current = true;
      return;
    }
    const timer = setTimeout(() => {
      void fetchProducts();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchProducts]);

  function clearAllFilters() {
    setQ("");
    setCategory("");
    setRoom("");
    setCollection("");
    setColor("");
    setMaterial("");
    setMinPrice("");
    setMaxPrice("");
    setInStock(false);
    setMinRating("");
    setSort("featured");
    setPage(1);
    router.replace("/shop");
  }

  const hasActiveFilters = Boolean(
    q ||
      category ||
      room ||
      collection ||
      color ||
      material ||
      minPrice ||
      maxPrice ||
      inStock ||
      minRating
  );

  const filterSidebar = (
    <div className="space-y-7">
      {/* Search */}
      <div>
        <label className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#242424]">
          Search Catalog
        </label>
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          placeholder="Sofa, oak, travertine..."
          className="mt-2 w-full border border-[#E3DCD0] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#242424] placeholder:text-[#77736E] focus:border-[#A77B52] focus:outline-none"
        />
      </div>

      {/* Category */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#242424]">
          Category
        </p>
        <div className="mt-2.5 space-y-1.5">
          <button
            type="button"
            onClick={() => {
              setCategory("");
              setPage(1);
            }}
            className={`flex w-full items-center justify-between py-1 text-left text-sm transition-colors ${
              !category
                ? "font-semibold text-[#A77B52]"
                : "text-[#77736E] hover:text-[#242424]"
            }`}
          >
            <span>All Categories</span>
          </button>
          {facets.categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategory(cat.slug);
                setPage(1);
              }}
              className={`flex w-full items-center justify-between py-1 text-left text-sm transition-colors ${
                category === cat.slug
                  ? "font-semibold text-[#A77B52]"
                  : "text-[#77736E] hover:text-[#242424]"
              }`}
            >
              <span>{cat.name}</span>
              <span className="text-xs text-[#77736E]/70">
                {cat.productCount}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Room */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#242424]">
          Room
        </p>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {ROOM_OPTIONS.map((opt) => (
            <button
              key={opt.value || "all"}
              type="button"
              onClick={() => {
                setRoom(opt.value);
                setPage(1);
              }}
              className={`border px-2.5 py-1 text-xs transition-colors ${
                room === opt.value
                  ? "border-[#242424] bg-[#242424] text-white"
                  : "border-[#E3DCD0] bg-[#FFFFFF] text-[#77736E] hover:border-[#A77B52] hover:text-[#242424]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#242424]">
          Price ({currency})
        </p>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            value={minPrice}
            onChange={(e) => {
              setMinPrice(e.target.value);
              setPage(1);
            }}
            placeholder="Min"
            aria-label="Minimum price"
            className="border border-[#E3DCD0] bg-[#FFFFFF] px-3 py-2 text-xs focus:border-[#A77B52] focus:outline-none"
          />
          <input
            type="number"
            min={0}
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              setPage(1);
            }}
            placeholder={
              currency === "USD"
                ? `Max ${facets.maxPriceUSD}`
                : `Max ${facets.maxPriceETB}`
            }
            aria-label="Maximum price"
            className="border border-[#E3DCD0] bg-[#FFFFFF] px-3 py-2 text-xs focus:border-[#A77B52] focus:outline-none"
          />
        </div>
      </div>

      {/* Color */}
      {facets.colors.length > 0 && (
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#242424]">
            Finish &amp; Color
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {facets.colors.map((c) => {
              const active = color === c.colorName;
              return (
                <button
                  key={c.colorName}
                  type="button"
                  onClick={() => {
                    setColor(active ? "" : c.colorName);
                    setPage(1);
                  }}
                  className={`flex items-center gap-1.5 border px-2.5 py-1 text-xs ${
                    active
                      ? "border-[#242424] bg-[#FFFFFF] font-semibold text-[#242424]"
                      : "border-[#E3DCD0] bg-[#FFFFFF] text-[#77736E] hover:border-[#A77B52]"
                  }`}
                >
                  <span
                    style={{ backgroundColor: c.colorHex }}
                    className="h-3 w-3 rounded-full border border-[#242424]/25"
                  />
                  {c.colorName}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Material */}
      {facets.materials.length > 0 && (
        <div>
          <label className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#242424]">
            Material
          </label>
          <select
            value={material}
            onChange={(e) => {
              setMaterial(e.target.value);
              setPage(1);
            }}
            className="mt-2 w-full border border-[#E3DCD0] bg-[#FFFFFF] px-3 py-2.5 text-xs text-[#242424] focus:border-[#A77B52] focus:outline-none"
          >
            <option value="">All Materials</option>
            {facets.materials.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Rating & Availability */}
      <div className="space-y-3 border-t border-[#E3DCD0] pt-5">
        <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#242424]">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => {
              setInStock(e.target.checked);
              setPage(1);
            }}
            className="h-4 w-4 accent-[#A77B52]"
          />
          In stock &amp; ready to dispatch
        </label>

        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#242424]">
            Minimum Rating
          </p>
          <div className="mt-2 flex gap-2">
            {[
              { value: "", label: "All" },
              { value: "4", label: "4+" },
              { value: "4.5", label: "4.5+" },
            ].map((r) => (
              <button
                key={r.label}
                type="button"
                onClick={() => {
                  setMinRating(r.value);
                  setPage(1);
                }}
                className={`flex items-center gap-1 border px-2.5 py-1 text-xs ${
                  minRating === r.value
                    ? "border-[#242424] bg-[#242424] text-white"
                    : "border-[#E3DCD0] bg-[#FFFFFF] text-[#77736E]"
                }`}
              >
                {r.value && <Star className="h-3 w-3 fill-[#A77B52] text-[#A77B52]" />}
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={clearAllFilters}
          className="w-full border border-[#242424] py-2.5 text-xs font-semibold uppercase tracking-[0.15em] text-[#242424] hover:bg-[#242424] hover:text-white"
        >
          Reset All Filters
        </button>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      {/* Header */}
      <div className="flex flex-col justify-between gap-6 border-b border-[#E3DCD0] pb-8 md:flex-row md:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#A77B52]">
            Architectural Collection
          </p>
          <h1 className="mt-2 font-editorial text-4xl font-medium text-[#242424] sm:text-5xl">
            {category
              ? facets.categories.find((c) => c.slug === category)?.name ||
                "Furniture Catalog"
              : collection || "All Furniture Pieces"}
          </h1>
          <p className="mt-2 text-sm text-[#77736E]">
            Showing {total} sculpted {total === 1 ? "piece" : "pieces"} crafted
            for timeless residential and studio interiors.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="inline-flex items-center gap-2 border border-[#E3DCD0] bg-[#FFFFFF] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#242424] lg:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters
          </button>

          <select
            aria-label="Sort products"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="border border-[#E3DCD0] bg-[#FFFFFF] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#242424] focus:border-[#A77B52] focus:outline-none"
          >
            <option value="featured">Sort: Featured</option>
            <option value="newest">Sort: New Arrivals</option>
            <option value="bestseller">Sort: Best Sellers</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
          </select>
        </div>
      </div>

      {/* Layout Grid */}
      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block">
          {filterSidebar}
        </aside>

        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="aspect-[4/5] animate-pulse border border-[#E3DCD0] bg-[#EFE9DE]"
                />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="border border-[#E3DCD0] bg-[#FFFFFF] p-12 text-center">
              <h2 className="font-editorial text-3xl text-[#242424]">
                No pieces match your current filters
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#77736E]">
                Adjust your price ceiling, material, or finish selection to
                discover more of the FURNOVA collection.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-6 bg-[#242424] px-7 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-[#A77B52]"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-12 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="border border-[#E3DCD0] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold uppercase tracking-wider disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="px-3 text-xs text-[#77736E]">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="border border-[#E3DCD0] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold uppercase tracking-wider disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-[80] flex lg:hidden">
          <div
            onClick={() => setMobileFiltersOpen(false)}
            className="fixed inset-0 bg-[#242424]/45"
          />
          <div className="relative z-10 flex h-full w-full max-w-xs flex-col bg-[#F8F6F1] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E3DCD0] pb-4">
              <h2 className="font-editorial text-2xl">Refine Selection</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-5 flex-1 overflow-y-auto">{filterSidebar}</div>
          </div>
        </div>
      )}
    </div>
  );
}
