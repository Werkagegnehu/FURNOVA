"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2 } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { formatPrice } from "@/lib/currency";
import { DELIVERY_OPTIONS, type DeliveryOptionKey } from "@/lib/ethiopia";

export default function CartPage() {
  const {
    cart,
    currency,
    updateCartQuantity,
    removeCartItem,
    applyCoupon,
    refreshCart,
    showToast,
  } = useStore();

  const [couponInput, setCouponInput] = useState("");
  const [selectedDelivery, setSelectedDelivery] =
    useState<DeliveryOptionKey>("ADDIS_WHITE_GLOVE");

  async function handleDeliveryChange(option: DeliveryOptionKey) {
    setSelectedDelivery(option);
    await refreshCart(option);
  }

  async function handleApplyCoupon(e: React.FormEvent) {
    e.preventDefault();
    const res = await applyCoupon(couponInput);
    showToast(res.message, res.ok ? "success" : "error");
    if (res.ok) setCouponInput("");
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="border-b border-[#E3DCD0] pb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A77B52]">
          FURNOVA Bag
        </p>
        <h1 className="mt-2 font-editorial text-4xl font-medium text-[#242424] sm:text-5xl">
          Shopping Bag ({cart.itemCount})
        </h1>
      </div>

      {cart.items.length === 0 ? (
        <div className="mt-12 border border-[#E3DCD0] bg-[#FFFFFF] px-6 py-16 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center border border-[#E3DCD0] bg-[#EFE9DE]">
            <ShoppingBag className="h-6 w-6 text-[#A77B52]" />
          </div>
          <h2 className="mt-5 font-editorial text-3xl text-[#242424]">
            Your shopping bag is currently empty
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#77736E]">
            Browse our sculpted sofas, solid oak dining tables, and tactile
            lighting to curate your residence.
          </p>
          <Link
            href="/shop"
            className="mt-7 inline-flex items-center gap-2 bg-[#242424] px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-[#A77B52]"
          >
            Continue Shopping
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <ul className="divide-y divide-[#E3DCD0] border-y border-[#E3DCD0] bg-[#FFFFFF]">
              {cart.items.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center"
                >
                  <Link
                    href={`/products/${item.productSlug}`}
                    className="relative h-28 w-24 shrink-0 overflow-hidden border border-[#E3DCD0] bg-[#EFE9DE]"
                  >
                    <Image
                      src={item.imageUrl}
                      alt={item.productName}
                      fill
                      sizes="96px"
                      className="object-cover"
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/products/${item.productSlug}`}
                      className="font-editorial text-2xl font-medium text-[#242424] hover:text-[#A77B52]"
                    >
                      {item.productName}
                    </Link>
                    {item.variantName && (
                      <p className="mt-1 text-xs text-[#77736E]">
                        Finish: {item.variantName}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-[#77736E]">
                      Unit: {formatPrice(item.unitPrice, currency)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="flex items-center border border-[#E3DCD0] bg-[#F8F6F1]">
                      <button
                        type="button"
                        onClick={() =>
                          void updateCartQuantity(item.id, item.quantity - 1)
                        }
                        aria-label="Decrease quantity"
                        className="px-3 py-2 hover:bg-[#EFE9DE]"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-8 text-center text-sm font-medium">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          void updateCartQuantity(item.id, item.quantity + 1)
                        }
                        disabled={item.quantity >= item.maxStock}
                        aria-label="Increase quantity"
                        className="px-3 py-2 hover:bg-[#EFE9DE] disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <span className="w-28 text-right text-sm font-semibold text-[#242424]">
                      {formatPrice(item.lineTotal, currency)}
                    </span>

                    <button
                      type="button"
                      onClick={() => void removeCartItem(item.id)}
                      aria-label={`Remove ${item.productName}`}
                      className="p-2 text-[#77736E] hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <aside className="lg:col-span-4">
            <div className="border border-[#E3DCD0] bg-[#FFFFFF] p-6">
              <h2 className="font-editorial text-2xl font-medium text-[#242424]">
                Order Summary
              </h2>

              <div className="mt-5">
                <label className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#77736E]">
                  Estimate Delivery Zone
                </label>
                <select
                  value={selectedDelivery}
                  onChange={(e) =>
                    void handleDeliveryChange(
                      e.target.value as DeliveryOptionKey
                    )
                  }
                  className="mt-2 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2.5 text-xs text-[#242424] focus:border-[#A77B52] focus:outline-none"
                >
                  {DELIVERY_OPTIONS.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {cart.coupon ? (
                <div className="mt-4 flex items-center justify-between border border-[#A77B52]/30 bg-[#EFE9DE] px-3 py-2 text-xs">
                  <span className="flex items-center gap-1.5">
                    <Tag className="h-3.5 w-3.5 text-[#A77B52]" />
                    <strong>{cart.coupon.code}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => void applyCoupon("")}
                    className="underline"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="mt-4 flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Discount code"
                    className="flex-1 border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-xs focus:border-[#A77B52] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="border border-[#242424] px-4 py-2 text-xs font-semibold uppercase tracking-wider hover:bg-[#242424] hover:text-white"
                  >
                    Apply
                  </button>
                </form>
              )}

              <dl className="mt-6 space-y-2.5 border-t border-[#E3DCD0] pt-5 text-sm">
                <div className="flex justify-between text-[#77736E]">
                  <dt>Subtotal</dt>
                  <dd>{formatPrice(cart.subtotal, currency)}</dd>
                </div>
                {cart.discountAmount > 0 && (
                  <div className="flex justify-between text-[#A77B52]">
                    <dt>Discount</dt>
                    <dd>-{formatPrice(cart.discountAmount, currency)}</dd>
                  </div>
                )}
                <div className="flex justify-between text-[#77736E]">
                  <dt>Delivery</dt>
                  <dd>
                    {cart.isFreeDelivery
                      ? "Complimentary"
                      : formatPrice(cart.deliveryFee, currency)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-[#E3DCD0] pt-3 text-base font-semibold text-[#242424]">
                  <dt>Total</dt>
                  <dd>{formatPrice(cart.total, currency)}</dd>
                </div>
              </dl>

              <Link
                href="/checkout"
                className="mt-6 flex w-full items-center justify-center gap-2 bg-[#242424] py-4 text-xs font-semibold uppercase tracking-[0.18em] text-white transition-colors hover:bg-[#A77B52]"
              >
                Proceed to Checkout
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
