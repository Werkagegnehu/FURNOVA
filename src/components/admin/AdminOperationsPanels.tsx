"use client";

import React, { useState } from "react";
import { Trash2 } from "lucide-react";
import { formatPrice, type SupportedCurrency } from "@/lib/currency";
import { formatDate } from "@/lib/utils";
import type { StoreConfigValue } from "@/lib/store-settings";
import { useStore } from "@/components/providers/StoreProvider";

export interface AdminOrder {
  id: string;
  orderNumber: string;
  trackingCode: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  status: string;
  paymentStatus: string;
  deliveryOption: string;
  currency: SupportedCurrency;
  totalAmount: number;
  createdAt: string;
  items: Array<{ id: string; productName: string; quantity: number }>;
}

export interface AdminCustomer {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: "CUSTOMER" | "ADMIN";
  isActive: boolean;
  orderCount: number;
  totalSpentETB: number;
  createdAt: string;
}

export interface AdminCoupon {
  id: string;
  code: string;
  description: string;
  discountType: "PERCENTAGE" | "FIXED_ETB" | "FIXED_USD";
  discountValue: number;
  usedCount: number;
  isActive: boolean;
}

export interface AdminBanner {
  id: string;
  title: string;
  subtitle: string;
  placement: "ANNOUNCEMENT" | "HERO_PROMO" | "MID_PAGE";
  isActive: boolean;
}

export interface AdminReview {
  id: string;
  rating: number;
  title: string;
  comment: string;
  status: "PUBLISHED" | "PENDING" | "HIDDEN";
  user: { name: string; email: string };
  product: { name: string };
}

export interface AdminNewsletterItem {
  id: string;
  email: string;
  name: string | null;
  source: string;
  createdAt: string;
}

export interface AdminInquiryItem {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export function AdminOrdersPanel({
  orders,
  onReload,
}: {
  orders: AdminOrder[];
  onReload: () => Promise<void>;
}) {
  const { showToast } = useStore();

  async function updateOrder(
    id: string,
    patch: { status?: string; paymentStatus?: string }
  ) {
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      await onReload();
      showToast("Order updated.", "success");
    }
  }

  return (
    <div className="space-y-6">
      <h2 className="font-editorial text-3xl text-[#242424]">
        Orders &amp; Delivery Management ({orders.length})
      </h2>
      <div className="overflow-x-auto border border-[#E3DCD0] bg-[#FFFFFF]">
        <table className="w-full min-w-[820px] border-collapse text-left text-xs">
          <thead className="border-b border-[#E3DCD0] bg-[#EFE9DE]/60 uppercase tracking-wider text-[#77736E]">
            <tr>
              <th className="p-4">Order</th>
              <th className="p-4">Customer</th>
              <th className="p-4">Items</th>
              <th className="p-4">Total</th>
              <th className="p-4">Fulfillment Status</th>
              <th className="p-4">Payment</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3DCD0]">
            {orders.map((order) => (
              <tr key={order.id}>
                <td className="p-4">
                  <p className="font-semibold text-[#242424]">
                    {order.orderNumber}
                  </p>
                  <p className="text-[#A77B52]">{order.trackingCode}</p>
                  <p className="text-[#77736E]">{formatDate(order.createdAt)}</p>
                </td>
                <td className="p-4">
                  <p className="font-medium text-[#242424]">
                    {order.customerName}
                  </p>
                  <p className="text-[#77736E]">{order.customerEmail}</p>
                  <p className="text-[#77736E]">{order.customerPhone}</p>
                </td>
                <td className="p-4">
                  {order.items.map((i) => (
                    <p key={i.id}>
                      {i.productName} × {i.quantity}
                    </p>
                  ))}
                </td>
                <td className="p-4 font-semibold">
                  {formatPrice(order.totalAmount, order.currency)}
                </td>
                <td className="p-4">
                  <select
                    value={order.status}
                    onChange={(e) =>
                      void updateOrder(order.id, { status: e.target.value })
                    }
                    className="border border-[#E3DCD0] bg-[#F8F6F1] px-2.5 py-1.5 text-xs"
                  >
                    {[
                      "PENDING_PAYMENT",
                      "CONFIRMED",
                      "PROCESSING",
                      "CRAFTING",
                      "OUT_FOR_DELIVERY",
                      "DELIVERED",
                      "CANCELLED",
                    ].map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="p-4">
                  <select
                    value={order.paymentStatus}
                    onChange={(e) =>
                      void updateOrder(order.id, {
                        paymentStatus: e.target.value,
                      })
                    }
                    className="border border-[#E3DCD0] bg-[#F8F6F1] px-2.5 py-1.5 text-xs"
                  >
                    {[
                      "UNPAID",
                      "PENDING_VERIFICATION",
                      "PAID",
                      "FAILED",
                      "REFUNDED",
                    ].map((pst) => (
                      <option key={pst} value={pst}>
                        {pst}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminCustomersPanel({
  customers,
  onReload,
}: {
  customers: AdminCustomer[];
  onReload: () => Promise<void>;
}) {
  const { showToast } = useStore();

  async function toggleStatus(id: string, isActive: boolean) {
    const res = await fetch(`/api/admin/customers/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      showToast(data.error || "Unable to update customer.", "error");
      return;
    }
    await onReload();
    showToast("Customer status updated.", "success");
  }

  return (
    <div className="space-y-6">
      <h2 className="font-editorial text-3xl text-[#242424]">
        Customers &amp; Accounts ({customers.length})
      </h2>
      <div className="overflow-x-auto border border-[#E3DCD0] bg-[#FFFFFF]">
        <table className="w-full min-w-[700px] border-collapse text-left text-xs">
          <thead className="border-b border-[#E3DCD0] bg-[#EFE9DE]/60 uppercase tracking-wider text-[#77736E]">
            <tr>
              <th className="p-4">Name</th>
              <th className="p-4">Contact</th>
              <th className="p-4">Role</th>
              <th className="p-4">Orders</th>
              <th className="p-4">Total Spend (ETB)</th>
              <th className="p-4">Account</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3DCD0]">
            {customers.map((c) => (
              <tr key={c.id}>
                <td className="p-4 font-medium">{c.name}</td>
                <td className="p-4">
                  <p>{c.email}</p>
                  <p className="text-[#77736E]">{c.phone || "—"}</p>
                </td>
                <td className="p-4">{c.role}</td>
                <td className="p-4">{c.orderCount}</td>
                <td className="p-4 font-semibold">
                  {formatPrice(c.totalSpentETB, "ETB")}
                </td>
                <td className="p-4">
                  <button
                    type="button"
                    onClick={() => void toggleStatus(c.id, !c.isActive)}
                    className={`border px-3 py-1 font-semibold ${
                      c.isActive
                        ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                        : "border-red-300 bg-red-50 text-red-800"
                    }`}
                  >
                    {c.isActive ? "Active" : "Suspended"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminMarketingPanel({
  coupons,
  banners,
  reviews,
  subscribers,
  inquiries,
  onReload,
}: {
  coupons: AdminCoupon[];
  banners: AdminBanner[];
  reviews: AdminReview[];
  subscribers: AdminNewsletterItem[];
  inquiries: AdminInquiryItem[];
  onReload: () => Promise<void>;
}) {
  const { showToast } = useStore();
  const [code, setCode] = useState("");
  const [couponDesc, setCouponDesc] = useState("");
  const [discountType, setDiscountType] = useState<
    "PERCENTAGE" | "FIXED_ETB" | "FIXED_USD"
  >("PERCENTAGE");
  const [discountValue, setDiscountValue] = useState("10");

  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerSubtitle, setBannerSubtitle] = useState("");
  const [bannerPlacement, setBannerPlacement] = useState<
    "ANNOUNCEMENT" | "MID_PAGE"
  >("ANNOUNCEMENT");

  async function createCoupon(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code,
        description: couponDesc,
        discountType,
        discountValue: Number(discountValue),
        isActive: true,
      }),
    });
    if (res.ok) {
      setCode("");
      setCouponDesc("");
      await onReload();
      showToast("Coupon created.", "success");
    } else {
      showToast("Could not create coupon.", "error");
    }
  }

  async function deleteCoupon(id: string) {
    await fetch(`/api/admin/coupons/${id}`, { method: "DELETE" });
    await onReload();
  }

  async function createBanner(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/banners", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: bannerTitle,
        subtitle: bannerSubtitle,
        placement: bannerPlacement,
        isActive: true,
      }),
    });
    if (res.ok) {
      setBannerTitle("");
      setBannerSubtitle("");
      await onReload();
      showToast("Banner added.", "success");
    }
  }

  async function moderateReview(
    id: string,
    status: "PUBLISHED" | "PENDING" | "HIDDEN"
  ) {
    await fetch(`/api/admin/reviews/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await onReload();
    showToast("Review moderation updated.", "success");
  }

  return (
    <div className="space-y-10">
      {/* Coupons */}
      <section className="border border-[#E3DCD0] bg-[#FFFFFF] p-6">
        <h3 className="font-editorial text-2xl text-[#242424]">
          Coupons &amp; Promotional Codes
        </h3>
        <form
          onSubmit={createCoupon}
          className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-5"
        >
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="CODE (e.g. ADDIS15)"
            className="border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-xs"
          />
          <input
            type="text"
            required
            value={couponDesc}
            onChange={(e) => setCouponDesc(e.target.value)}
            placeholder="Description"
            className="border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-xs sm:col-span-2"
          />
          <select
            value={discountType}
            onChange={(e) =>
              setDiscountType(e.target.value as typeof discountType)
            }
            className="border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-xs"
          >
            <option value="PERCENTAGE">% Off</option>
            <option value="FIXED_ETB">Fixed ETB</option>
            <option value="FIXED_USD">Fixed USD</option>
          </select>
          <div className="flex gap-2">
            <input
              type="number"
              required
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              className="w-20 border border-[#E3DCD0] bg-[#F8F6F1] px-2.5 py-2 text-xs"
            />
            <button
              type="submit"
              className="flex-1 bg-[#242424] px-3 py-2 text-xs font-semibold uppercase text-white"
            >
              Add
            </button>
          </div>
        </form>

        <div className="mt-4 divide-y divide-[#E3DCD0] text-xs">
          {coupons.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between py-2.5"
            >
              <div>
                <strong className="text-[#242424]">{c.code}</strong> ·{" "}
                {c.description} ({c.discountType}: {c.discountValue}) · Used{" "}
                {c.usedCount}x
              </div>
              <button
                type="button"
                onClick={() => void deleteCoupon(c.id)}
                className="text-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Banners */}
      <section className="border border-[#E3DCD0] bg-[#FFFFFF] p-6">
        <h3 className="font-editorial text-2xl text-[#242424]">
          Promotional Banners
        </h3>
        <form
          onSubmit={createBanner}
          className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4"
        >
          <input
            type="text"
            required
            value={bannerTitle}
            onChange={(e) => setBannerTitle(e.target.value)}
            placeholder="Banner Title"
            className="border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-xs"
          />
          <input
            type="text"
            required
            value={bannerSubtitle}
            onChange={(e) => setBannerSubtitle(e.target.value)}
            placeholder="Subtitle message"
            className="border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-xs sm:col-span-2"
          />
          <div className="flex gap-2">
            <select
              value={bannerPlacement}
              onChange={(e) =>
                setBannerPlacement(e.target.value as typeof bannerPlacement)
              }
              className="border border-[#E3DCD0] bg-[#F8F6F1] px-2.5 py-2 text-xs"
            >
              <option value="ANNOUNCEMENT">Announcement</option>
              <option value="MID_PAGE">Mid-Page</option>
            </select>
            <button
              type="submit"
              className="bg-[#242424] px-4 py-2 text-xs font-semibold uppercase text-white"
            >
              Save
            </button>
          </div>
        </form>
        <div className="mt-4 space-y-2 text-xs">
          {banners.map((b) => (
            <div
              key={b.id}
              className="flex items-center justify-between border border-[#E3DCD0] p-3"
            >
              <div>
                <span className="font-semibold text-[#A77B52]">
                  {b.placement}
                </span>{" "}
                · <strong>{b.title}</strong> — {b.subtitle}
              </div>
              <button
                type="button"
                onClick={async () => {
                  await fetch(`/api/admin/banners/${b.id}`, {
                    method: "DELETE",
                  });
                  await onReload();
                }}
                className="text-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Reviews */}
      <section className="border border-[#E3DCD0] bg-[#FFFFFF] p-6">
        <h3 className="font-editorial text-2xl text-[#242424]">
          Review Moderation ({reviews.length})
        </h3>
        <div className="mt-4 divide-y divide-[#E3DCD0] text-xs">
          {reviews.map((r) => (
            <div
              key={r.id}
              className="flex flex-wrap items-center justify-between gap-4 py-3"
            >
              <div className="max-w-xl">
                <p className="font-semibold">
                  {r.product.name} · {r.rating}/5 — {r.title}
                </p>
                <p className="mt-0.5 text-[#77736E]">{r.comment}</p>
                <p className="mt-0.5 text-[#A77B52]">{r.user.name}</p>
              </div>
              <select
                value={r.status}
                onChange={(e) =>
                  void moderateReview(
                    r.id,
                    e.target.value as "PUBLISHED" | "PENDING" | "HIDDEN"
                  )
                }
                className="border border-[#E3DCD0] bg-[#F8F6F1] px-2.5 py-1.5"
              >
                <option value="PUBLISHED">Published</option>
                <option value="PENDING">Pending</option>
                <option value="HIDDEN">Hidden</option>
              </select>
            </div>
          ))}
        </div>
      </section>

      {/* Subscribers & Inquiries */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="border border-[#E3DCD0] bg-[#FFFFFF] p-6">
          <h3 className="font-editorial text-2xl text-[#242424]">
            Newsletter Subscribers ({subscribers.length})
          </h3>
          <ul className="mt-3 divide-y divide-[#E3DCD0] text-xs">
            {subscribers.map((s) => (
              <li key={s.id} className="flex justify-between py-2">
                <span>{s.email}</span>
                <span className="text-[#77736E]">{s.source}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="border border-[#E3DCD0] bg-[#FFFFFF] p-6">
          <h3 className="font-editorial text-2xl text-[#242424]">
            Concierge Inquiries ({inquiries.length})
          </h3>
          <ul className="mt-3 divide-y divide-[#E3DCD0] text-xs">
            {inquiries.map((inq) => (
              <li key={inq.id} className="py-2.5">
                <p className="font-semibold">
                  {inq.subject} ({inq.name} · {inq.email})
                </p>
                <p className="mt-0.5 text-[#77736E]">{inq.message}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

export function AdminSettingsPanel({
  initialSettings,
  integrations,
  onReload,
}: {
  initialSettings: StoreConfigValue;
  integrations: {
    cloudinaryConfigured: boolean;
    payments: Record<string, boolean>;
  };
  onReload: () => Promise<void>;
}) {
  const { showToast } = useStore();
  const [form, setForm] = useState<StoreConfigValue>(initialSettings);
  const [saving, setSaving] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        await onReload();
        showToast("Store settings updated.", "success");
      } else {
        showToast("Unable to save settings.", "error");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <form
        onSubmit={handleSave}
        className="space-y-4 border border-[#E3DCD0] bg-[#FFFFFF] p-6 lg:col-span-7"
      >
        <h2 className="font-editorial text-3xl text-[#242424]">
          Storefront Configuration
        </h2>
        <div>
          <label className="text-xs font-medium text-[#77736E]">
            Announcement Bar Message
          </label>
          <input
            type="text"
            value={form.announcementText}
            onChange={(e) =>
              setForm({ ...form, announcementText: e.target.value })
            }
            className="mt-1 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-sm"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-[#77736E]">
              ETB per 1 USD Rate
            </label>
            <input
              type="number"
              value={form.etbPerUsd}
              onChange={(e) =>
                setForm({ ...form, etbPerUsd: Number(e.target.value) })
              }
              className="mt-1 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-[#77736E]">
              Free Addis Delivery Threshold (ETB)
            </label>
            <input
              type="number"
              value={form.freeAddisDeliveryThresholdETB}
              onChange={(e) =>
                setForm({
                  ...form,
                  freeAddisDeliveryThresholdETB: Number(e.target.value),
                })
              }
              className="mt-1 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="text-xs font-medium text-[#77736E]">
            Showroom Address
          </label>
          <input
            type="text"
            value={form.addisShowroomAddress}
            onChange={(e) =>
              setForm({ ...form, addisShowroomAddress: e.target.value })
            }
            className="mt-1 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-sm"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-[#77736E]">
              Support Email
            </label>
            <input
              type="email"
              value={form.supportEmail}
              onChange={(e) =>
                setForm({ ...form, supportEmail: e.target.value })
              }
              className="mt-1 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-[#77736E]">
              Support Phone
            </label>
            <input
              type="text"
              value={form.supportPhone}
              onChange={(e) =>
                setForm({ ...form, supportPhone: e.target.value })
              }
              className="mt-1 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-sm"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="bg-[#242424] px-7 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-[#A77B52]"
        >
          {saving ? "Saving..." : "Save Store Settings"}
        </button>
      </form>

      <div className="border border-[#E3DCD0] bg-[#FFFFFF] p-6 lg:col-span-5">
        <h3 className="font-editorial text-2xl text-[#242424]">
          Environment Integrations Status
        </h3>
        <p className="mt-1 text-xs text-[#77736E]">
          Configured via server environment variables (.env).
        </p>
        <ul className="mt-4 space-y-3 text-xs">
          <li className="flex justify-between border-b border-[#E3DCD0] pb-2">
            <span>Cloudinary Media CDN</span>
            <strong
              className={
                integrations.cloudinaryConfigured
                  ? "text-emerald-700"
                  : "text-[#A77B52]"
              }
            >
              {integrations.cloudinaryConfigured
                ? "Live Cloudinary"
                : "Local /public/uploads Fallback"}
            </strong>
          </li>
          {Object.entries(integrations.payments).map(([provider, active]) => (
            <li
              key={provider}
              className="flex justify-between border-b border-[#E3DCD0] pb-2"
            >
              <span>{provider}</span>
              <strong
                className={active ? "text-emerald-700" : "text-[#77736E]"}
              >
                {active ? "Ready / Configured" : "Awaiting Keys in .env"}
              </strong>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
