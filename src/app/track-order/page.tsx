"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Package, Search, Truck } from "lucide-react";
import { formatPrice, type SupportedCurrency } from "@/lib/currency";
import { formatDate } from "@/lib/utils";

interface TrackedOrder {
  orderNumber: string;
  trackingCode: string;
  status: string;
  paymentStatus: string;
  deliveryOption: string;
  currency: SupportedCurrency;
  totalAmount: number;
  estimatedDeliveryDate: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    productName: string;
    variantName: string | null;
    quantity: number;
    lineTotal: number;
  }>;
}

const STATUS_TIMELINE = [
  "PENDING_PAYMENT",
  "CONFIRMED",
  "PROCESSING",
  "CRAFTING",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

function TrackOrderInner() {
  const sp = useSearchParams();
  const [ref, setRef] = useState(sp.get("ref") || "");
  const [email, setEmail] = useState("");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setOrder(null);
    setLoading(true);
    try {
      const res = await fetch(
        `/api/orders/track?ref=${encodeURIComponent(ref)}&email=${encodeURIComponent(
          email
        )}`,
        { cache: "no-store" }
      );
      const data = (await res.json()) as {
        order?: TrackedOrder;
        error?: string;
      };
      if (!res.ok || !data.order) {
        setError(data.error || "Order not found.");
      } else {
        setOrder(data.order);
      }
    } catch {
      setError("Network error while looking up order.");
    } finally {
      setLoading(false);
    }
  }

  const currentIdx = order ? STATUS_TIMELINE.indexOf(order.status) : -1;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A77B52]">
          Dispatch &amp; Freight Status
        </p>
        <h1 className="mt-2 font-editorial text-4xl font-medium text-[#242424] sm:text-5xl">
          Track Your FURNOVA Order
        </h1>
        <p className="mx-auto mt-2 max-w-lg text-sm text-[#77736E]">
          Enter your Order Number (e.g. FNV-2026-...) or Tracking Code along with
          the checkout email address.
        </p>
      </div>

      <form
        onSubmit={handleLookup}
        className="mt-8 grid grid-cols-1 gap-3 border border-[#E3DCD0] bg-[#FFFFFF] p-6 sm:grid-cols-12"
      >
        <input
          type="text"
          required
          value={ref}
          onChange={(e) => setRef(e.target.value)}
          placeholder="Order # or TRK-Code"
          className="border border-[#E3DCD0] bg-[#F8F6F1] px-4 py-3 text-sm focus:border-[#A77B52] focus:outline-none sm:col-span-5"
        />
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Checkout email (if signed out)"
          className="border border-[#E3DCD0] bg-[#F8F6F1] px-4 py-3 text-sm focus:border-[#A77B52] focus:outline-none sm:col-span-5"
        />
        <button
          type="submit"
          disabled={loading}
          className="flex items-center justify-center gap-2 bg-[#242424] px-5 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-[#A77B52] disabled:opacity-50 sm:col-span-2"
        >
          <Search className="h-3.5 w-3.5" />
          {loading ? "..." : "Track"}
        </button>
      </form>

      {error && (
        <div className="mt-6 border border-red-300 bg-red-50 px-5 py-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {order && (
        <div className="mt-8 border border-[#E3DCD0] bg-[#FFFFFF] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E3DCD0] pb-5">
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-[#77736E]">
                Order {order.orderNumber} · {order.trackingCode}
              </p>
              <h2 className="mt-1 font-editorial text-2xl text-[#242424]">
                Status: {order.status.replace(/_/g, " ")}
              </h2>
            </div>
            <div className="text-right text-xs text-[#77736E]">
              <p>Placed: {formatDate(order.createdAt)}</p>
              <p className="mt-0.5 font-semibold text-[#242424]">
                Payment: {order.paymentStatus.replace(/_/g, " ")}
              </p>
            </div>
          </div>

          {order.status !== "CANCELLED" && (
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-6">
              {STATUS_TIMELINE.map((stage, idx) => {
                const reached = idx <= currentIdx;
                return (
                  <div
                    key={stage}
                    className={`border p-3 text-center text-[11px] ${
                      reached
                        ? "border-[#A77B52] bg-[#EFE9DE] font-semibold text-[#242424]"
                        : "border-[#E3DCD0] text-[#77736E]"
                    }`}
                  >
                    {stage.replace(/_/g, " ")}
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#E3DCD0] pt-5 sm:grid-cols-2 text-sm">
            <div className="flex items-center gap-2.5 text-[#77736E]">
              <Truck className="h-4 w-4 text-[#A77B52]" />
              <span>
                Est. Delivery:{" "}
                <strong className="text-[#242424]">
                  {order.estimatedDeliveryDate
                    ? formatDate(order.estimatedDeliveryDate)
                    : "Pending schedule"}
                </strong>
              </span>
            </div>
            <div className="flex items-center justify-end gap-2.5 text-[#242424]">
              <Package className="h-4 w-4 text-[#A77B52]" />
              <span>
                Total:{" "}
                <strong>{formatPrice(order.totalAmount, order.currency)}</strong>
              </span>
            </div>
          </div>

          <ul className="mt-5 divide-y divide-[#E3DCD0] border-t border-[#E3DCD0] pt-3 text-sm">
            {order.items.map((item) => (
              <li key={item.id} className="flex justify-between py-2.5">
                <span>
                  {item.productName}{" "}
                  {item.variantName ? `(${item.variantName})` : ""} ×{" "}
                  {item.quantity}
                </span>
                <span className="font-medium">
                  {formatPrice(item.lineTotal, order.currency)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="p-16 text-center text-sm">Loading tracker...</div>}>
      <TrackOrderInner />
    </Suspense>
  );
}
