"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Pencil, Plus, Trash2, Upload, X } from "lucide-react";
import type { SerializedProduct } from "@/lib/catalog";
import { formatPrice } from "@/lib/currency";
import { useStore } from "@/components/providers/StoreProvider";

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string;
  sortOrder: number;
  isFeatured: boolean;
  _count?: { products: number };
}

interface VariantDraft {
  name: string;
  colorName: string;
  colorHex: string;
  material: string;
  sku: string;
  priceDeltaETB: number;
  priceDeltaUSD: number;
  stockQuantity: number;
  imageUrl: string;
  isDefault: boolean;
}

export function AdminProductManager({
  products,
  categories,
  onReload,
}: {
  products: SerializedProduct[];
  categories: AdminCategory[];
  onReload: () => Promise<void>;
}) {
  const { showToast } = useStore();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Product form fields
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id || "");
  const [room, setRoom] = useState<
    "LIVING_ROOM" | "BEDROOM" | "DINING" | "OFFICE" | "LIGHTING_ACCENTS"
  >("LIVING_ROOM");
  const [collectionTag, setCollectionTag] = useState("Nordic Autumn");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [priceETB, setPriceETB] = useState("75000");
  const [compareAtPriceETB, setCompareAtPriceETB] = useState("");
  const [priceUSD, setPriceUSD] = useState("590");
  const [compareAtPriceUSD, setCompareAtPriceUSD] = useState("");
  const [materialsText, setMaterialsText] = useState(
    "Solid European Oak, Belgian Bouclé"
  );
  const [dimensionsSummary, setDimensionsSummary] = useState(
    "220 × 94 × 78 cm"
  );
  const [deliveryInfo, setDeliveryInfo] = useState(
    "White-glove assembly included in Addis Ababa (3–5 days); regional & international crated freight available."
  );
  const [stockQuantity, setStockQuantity] = useState("8");
  const [badge, setBadge] = useState("NEW");
  const [isFeatured, setIsFeatured] = useState(true);
  const [isNewArrival, setIsNewArrival] = useState(true);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [images, setImages] = useState<
    Array<{ url: string; cloudinaryPublicId?: string | null; altText: string }>
  >([{ url: "/images/prod-sofa-oslo.jpg", altText: "Product studio view" }]);
  const [variants, setVariants] = useState<VariantDraft[]>([
    {
      name: "Warm Ivory / Natural Oak",
      colorName: "Warm Ivory",
      colorHex: "#F8F6F1",
      material: "Belgian Bouclé & Solid Oak",
      sku: "FNV-VAR-01",
      priceDeltaETB: 0,
      priceDeltaUSD: 0,
      stockQuantity: 8,
      imageUrl: "",
      isDefault: true,
    },
  ]);

  // Category creation state
  const [catName, setCatName] = useState("");
  const [catImageUrl, setCatImageUrl] = useState("/images/cat-sofas.jpg");

  function openNewProduct() {
    setEditingId(null);
    setName("");
    setSku(`FNV-${Date.now().toString().slice(-5)}`);
    setCategoryId(categories[0]?.id || "");
    setRoom("LIVING_ROOM");
    setCollectionTag("Nordic Autumn");
    setShortDescription("");
    setDescription("");
    setPriceETB("75000");
    setCompareAtPriceETB("");
    setPriceUSD("590");
    setCompareAtPriceUSD("");
    setMaterialsText("Solid European Oak, Belgian Bouclé");
    setDimensionsSummary("220 × 94 × 78 cm");
    setStockQuantity("8");
    setBadge("NEW");
    setIsFeatured(true);
    setIsNewArrival(true);
    setIsBestSeller(false);
    setIsActive(true);
    setImages([{ url: "/images/prod-sofa-oslo.jpg", altText: "Studio view" }]);
    setVariants([
      {
        name: "Warm Ivory / Natural Oak",
        colorName: "Warm Ivory",
        colorHex: "#F8F6F1",
        material: "Belgian Bouclé & Solid Oak",
        sku: `FNV-V-${Date.now().toString().slice(-4)}`,
        priceDeltaETB: 0,
        priceDeltaUSD: 0,
        stockQuantity: 8,
        imageUrl: "",
        isDefault: true,
      },
    ]);
    setFormOpen(true);
  }

  function openEditProduct(p: SerializedProduct) {
    setEditingId(p.id);
    setName(p.name);
    setSku(p.sku);
    setCategoryId(p.categoryId);
    setRoom(p.room);
    setCollectionTag(p.collectionTag || "");
    setShortDescription(p.shortDescription);
    setDescription(p.description);
    setPriceETB(String(p.priceETB));
    setCompareAtPriceETB(
      p.compareAtPriceETB != null ? String(p.compareAtPriceETB) : ""
    );
    setPriceUSD(String(p.priceUSD));
    setCompareAtPriceUSD(
      p.compareAtPriceUSD != null ? String(p.compareAtPriceUSD) : ""
    );
    setMaterialsText(p.materials.join(", "));
    setDimensionsSummary(p.dimensions.summary || "200 × 90 × 76 cm");
    setDeliveryInfo(p.deliveryInfo);
    setStockQuantity(String(p.stockQuantity));
    setBadge(p.badge || "");
    setIsFeatured(p.isFeatured);
    setIsNewArrival(p.isNewArrival);
    setIsBestSeller(p.isBestSeller);
    setIsActive(p.isActive);
    setImages(
      p.images.map((i) => ({ url: i.url, altText: i.altText || p.name }))
    );
    setVariants(
      p.variants.map((v) => ({
        name: v.name,
        colorName: v.colorName,
        colorHex: v.colorHex,
        material: v.material,
        sku: v.sku,
        priceDeltaETB: v.priceDeltaETB,
        priceDeltaUSD: v.priceDeltaUSD,
        stockQuantity: v.stockQuantity,
        imageUrl: v.imageUrl || "",
        isDefault: v.isDefault,
      }))
    );
    setFormOpen(true);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: fd,
      });
      const data = (await res.json()) as {
        url?: string;
        cloudinaryPublicId?: string | null;
        provider?: string;
        error?: string;
      };
      if (!res.ok || !data.url) {
        showToast(data.error || "Upload failed.", "error");
        return;
      }
      setImages((prev) => [
        ...prev,
        {
          url: data.url!,
          cloudinaryPublicId: data.cloudinaryPublicId ?? null,
          altText: name || "FURNOVA studio image",
        },
      ]);
      showToast(`Image uploaded (${data.provider}).`, "success");
    } finally {
      setUploading(false);
    }
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        sku,
        categoryId,
        room,
        collectionTag,
        shortDescription,
        description,
        priceETB: Number(priceETB),
        compareAtPriceETB: compareAtPriceETB ? Number(compareAtPriceETB) : null,
        priceUSD: Number(priceUSD),
        compareAtPriceUSD: compareAtPriceUSD ? Number(compareAtPriceUSD) : null,
        materials: materialsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        dimensions: {
          widthCm: 210,
          depthCm: 92,
          heightCm: 78,
          summary: dimensionsSummary,
        },
        specifications: {
          Frame: "Kiln-dried solid hardwood",
          Finish: "Zero-VOC natural architectural oil",
          Warranty: "5-Year Structural Joinery",
        },
        deliveryInfo,
        leadTimeDays: 5,
        stockQuantity: Number(stockQuantity),
        lowStockThreshold: 5,
        badge: badge.trim() || null,
        isFeatured,
        isNewArrival,
        isBestSeller,
        isActive,
        images: images.map((img, i) => ({
          url: img.url,
          cloudinaryPublicId: img.cloudinaryPublicId ?? null,
          altText: img.altText || name,
          isPrimary: i === 0,
        })),
        variants,
      };

      const url = editingId
        ? `/api/admin/products/${editingId}`
        : "/api/admin/products";
      const res = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast(data.error || "Could not save product.", "error");
        return;
      }
      setFormOpen(false);
      await onReload();
      showToast(
        editingId ? "Product updated." : "New product published.",
        "success"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteProduct(id: string) {
    const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    const data = (await res.json()) as { message?: string; error?: string };
    if (!res.ok) {
      showToast(data.error || "Could not delete product.", "error");
      return;
    }
    await onReload();
    showToast(data.message || "Product removed.", "info");
  }

  async function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: catName,
        imageUrl: catImageUrl,
        sortOrder: categories.length + 1,
        isFeatured: true,
      }),
    });
    if (res.ok) {
      setCatName("");
      await onReload();
      showToast("Category created.", "success");
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-editorial text-3xl text-[#242424]">
            Products, Variants &amp; Categories
          </h2>
          <p className="text-xs text-[#77736E]">
            Manage inventory, pricing in ETB &amp; USD, discounts, and Cloudinary/local
            imagery.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewProduct}
          className="inline-flex items-center gap-2 bg-[#242424] px-5 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-white hover:bg-[#A77B52]"
        >
          <Plus className="h-4 w-4" />
          Add Furniture Piece
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSaveProduct}
          className="space-y-5 border border-[#A77B52]/50 bg-[#FFFFFF] p-6"
        >
          <div className="flex items-center justify-between border-b border-[#E3DCD0] pb-3">
            <h3 className="font-editorial text-2xl">
              {editingId ? "Edit Product" : "Create New Product"}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="text-[#77736E] hover:text-[#242424]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Product Name"
              className="border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-sm sm:col-span-2"
            />
            <input
              type="text"
              required
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="SKU"
              className="border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-sm"
            />
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-sm"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={room}
              onChange={(e) => setRoom(e.target.value as typeof room)}
              className="border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-sm"
            >
              <option value="LIVING_ROOM">Living Room</option>
              <option value="BEDROOM">Bedroom</option>
              <option value="DINING">Dining</option>
              <option value="OFFICE">Office</option>
              <option value="LIGHTING_ACCENTS">Lighting &amp; Accents</option>
            </select>
            <input
              type="text"
              value={collectionTag}
              onChange={(e) => setCollectionTag(e.target.value)}
              placeholder="Collection Tag"
              className="border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            <div>
              <label className="text-[11px] text-[#77736E]">Price ETB *</label>
              <input
                type="number"
                required
                value={priceETB}
                onChange={(e) => setPriceETB(e.target.value)}
                className="mt-1 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] text-[#77736E]">
                Compare ETB
              </label>
              <input
                type="number"
                value={compareAtPriceETB}
                onChange={(e) => setCompareAtPriceETB(e.target.value)}
                className="mt-1 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] text-[#77736E]">Price USD *</label>
              <input
                type="number"
                required
                value={priceUSD}
                onChange={(e) => setPriceUSD(e.target.value)}
                className="mt-1 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] text-[#77736E]">Stock Qty *</label>
              <input
                type="number"
                required
                value={stockQuantity}
                onChange={(e) => setStockQuantity(e.target.value)}
                className="mt-1 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] text-[#77736E]">Badge</label>
              <input
                type="text"
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                placeholder="NEW / BEST SELLER"
                className="mt-1 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input
              type="text"
              required
              minLength={10}
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="Short Editorial Summary (min 10 chars)"
              className="border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              value={materialsText}
              onChange={(e) => setMaterialsText(e.target.value)}
              placeholder="Materials (comma separated)"
              className="border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-sm"
            />
            <textarea
              rows={3}
              required
              minLength={20}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Full craftsmanship & architectural description (min 20 chars)"
              className="border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-sm sm:col-span-2"
            />
            <input
              type="text"
              required
              value={dimensionsSummary}
              onChange={(e) => setDimensionsSummary(e.target.value)}
              placeholder="Dimensions (e.g. 220 × 94 × 78 cm)"
              className="border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              value={deliveryInfo}
              onChange={(e) => setDeliveryInfo(e.target.value)}
              placeholder="Delivery details"
              className="border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-sm"
            />
          </div>

          {/* Image Upload */}
          <div className="border border-[#E3DCD0] bg-[#F8F6F1] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-wider">
                Product Images (Cloudinary / Local Upload)
              </p>
              <label className="inline-flex cursor-pointer items-center gap-2 border border-[#242424] bg-white px-3 py-1.5 text-xs font-semibold hover:bg-[#242424] hover:text-white">
                <Upload className="h-3.5 w-3.5" />
                {uploading ? "Uploading..." : "Upload Image"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>
            <div className="mt-3 flex flex-wrap gap-3">
              {images.map((img, i) => (
                <div
                  key={`${img.url}-${i}`}
                  className="relative h-20 w-16 border border-[#E3DCD0] bg-white"
                >
                  <Image
                    src={img.url}
                    alt={img.altText}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                  {images.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setImages((prev) => prev.filter((_, idx) => idx !== i))
                      }
                      className="absolute -right-2 -top-2 rounded-full bg-[#242424] p-0.5 text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Variant Row */}
          <div className="border border-[#E3DCD0] bg-[#F8F6F1] p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider">
                Color &amp; Material Variants
              </p>
              <button
                type="button"
                onClick={() =>
                  setVariants((prev) => [
                    ...prev,
                    {
                      name: "Charcoal Wool / Smoked Oak",
                      colorName: "Charcoal",
                      colorHex: "#242424",
                      material: "Wool & Smoked Oak",
                      sku: `${sku || "FNV"}-V${prev.length + 1}`,
                      priceDeltaETB: 0,
                      priceDeltaUSD: 0,
                      stockQuantity: Number(stockQuantity) || 5,
                      imageUrl: "",
                      isDefault: false,
                    },
                  ])
                }
                className="text-xs font-semibold text-[#A77B52] underline"
              >
                + Add Variant
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {variants.map((v, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-2 gap-2 sm:grid-cols-6"
                >
                  <input
                    type="text"
                    value={v.name}
                    onChange={(e) => {
                      const next = [...variants];
                      next[idx] = { ...v, name: e.target.value };
                      setVariants(next);
                    }}
                    placeholder="Variant name"
                    className="border border-[#E3DCD0] bg-white px-2.5 py-1.5 text-xs sm:col-span-2"
                  />
                  <input
                    type="text"
                    value={v.colorName}
                    onChange={(e) => {
                      const next = [...variants];
                      next[idx] = { ...v, colorName: e.target.value };
                      setVariants(next);
                    }}
                    placeholder="Color"
                    className="border border-[#E3DCD0] bg-white px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={v.colorHex}
                    onChange={(e) => {
                      const next = [...variants];
                      next[idx] = { ...v, colorHex: e.target.value };
                      setVariants(next);
                    }}
                    placeholder="#F8F6F1"
                    className="border border-[#E3DCD0] bg-white px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={v.sku}
                    onChange={(e) => {
                      const next = [...variants];
                      next[idx] = { ...v, sku: e.target.value };
                      setVariants(next);
                    }}
                    placeholder="Variant SKU"
                    className="border border-[#E3DCD0] bg-white px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    value={v.stockQuantity}
                    onChange={(e) => {
                      const next = [...variants];
                      next[idx] = {
                        ...v,
                        stockQuantity: Number(e.target.value),
                      };
                      setVariants(next);
                    }}
                    placeholder="Stock"
                    className="border border-[#E3DCD0] bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-5 text-xs">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              Featured
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isNewArrival}
                onChange={(e) => setIsNewArrival(e.target.checked)}
              />
              New Arrival
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isBestSeller}
                onChange={(e) => setIsBestSeller(e.target.checked)}
              />
              Best Seller
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              Published
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="bg-[#242424] px-7 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-[#A77B52] disabled:opacity-50"
          >
            {saving
              ? "Saving..."
              : editingId
                ? "Update Product"
                : "Publish Product"}
          </button>
        </form>
      )}

      {/* Products Table */}
      <div className="overflow-x-auto border border-[#E3DCD0] bg-[#FFFFFF]">
        <table className="w-full min-w-[700px] border-collapse text-left text-sm">
          <thead className="border-b border-[#E3DCD0] bg-[#EFE9DE]/60 text-xs uppercase tracking-wider text-[#77736E]">
            <tr>
              <th className="p-4">Piece</th>
              <th className="p-4">Category</th>
              <th className="p-4">Price (ETB / USD)</th>
              <th className="p-4">Stock</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3DCD0]">
            {products.map((p) => (
              <tr key={p.id} className="hover:bg-[#F8F6F1]/60">
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="relative h-12 w-10 shrink-0 bg-[#EFE9DE]">
                      <Image
                        src={p.images[0]?.url || "/images/cat-sofas.jpg"}
                        alt={p.name}
                        fill
                        sizes="40px"
                        className="object-cover"
                      />
                    </div>
                    <div>
                      <p className="font-medium text-[#242424]">{p.name}</p>
                      <p className="text-xs text-[#77736E]">{p.sku}</p>
                    </div>
                  </div>
                </td>
                <td className="p-4 text-xs text-[#77736E]">
                  {p.category.name}
                </td>
                <td className="p-4 text-xs">
                  <p className="font-semibold text-[#242424]">
                    {formatPrice(p.priceETB, "ETB")}
                  </p>
                  <p className="text-[#77736E]">
                    {formatPrice(p.priceUSD, "USD")}
                  </p>
                </td>
                <td className="p-4 text-xs">
                  <span
                    className={`px-2 py-0.5 font-semibold ${
                      p.stockQuantity <= p.lowStockThreshold
                        ? "bg-amber-100 text-amber-800"
                        : "bg-emerald-50 text-emerald-800"
                    }`}
                  >
                    {p.stockQuantity} in stock
                  </span>
                </td>
                <td className="p-4 text-xs">
                  {p.isActive ? "Active" : "Archived"}
                </td>
                <td className="p-4 text-right">
                  <div className="inline-flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEditProduct(p)}
                      aria-label={`Edit ${p.name}`}
                      className="border border-[#E3DCD0] p-1.5 hover:border-[#242424]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteProduct(p.id)}
                      aria-label={`Delete ${p.name}`}
                      className="border border-[#E3DCD0] p-1.5 text-red-700 hover:border-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Category Quick Manager */}
      <div className="border border-[#E3DCD0] bg-[#FFFFFF] p-6">
        <h3 className="font-editorial text-2xl text-[#242424]">
          Furniture Categories ({categories.length})
        </h3>
        <form
          onSubmit={handleCreateCategory}
          className="mt-4 flex flex-wrap gap-3"
        >
          <input
            type="text"
            required
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            placeholder="New category name"
            className="border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-xs"
          />
          <input
            type="text"
            required
            value={catImageUrl}
            onChange={(e) => setCatImageUrl(e.target.value)}
            placeholder="Image path (/images/cat-sofas.jpg)"
            className="flex-1 border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-xs"
          />
          <button
            type="submit"
            className="bg-[#242424] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white"
          >
            Add Category
          </button>
        </form>
        <div className="mt-4 flex flex-wrap gap-2">
          {categories.map((c) => (
            <span
              key={c.id}
              className="border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-1.5 text-xs"
            >
              {c.name} ({c._count?.products ?? 0})
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
