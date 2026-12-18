"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, ShoppingBag, Tag, Trash2, X } from "lucide-react";
import { formatPrice } from "@/lib/currency";
import { useStore } from "@/components/providers/StoreProvider";

export function CartDrawer() {
  const {
    cart,
    currency,
    isCartOpen,
    setIsCartOpen,
    updateCartQuantity,
    removeCartItem,
    applyCoupon,
    showToast,
  } = useStore();
  const [couponInput, setCouponInput] = useState("");
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const freeThreshold = currency === "USD" ? 600 : 75000;
  const remainingForFree = Math.max(0, freeThreshold - cart.subtotal);
  const progress = Math.min(100, Math.round((cart.subtotal / freeThreshold) * 100));

  async function handleCouponSubmit(e: React.FormEvent) {
    e.preventDefault();
    setApplyingCoupon(true);
    const res = await applyCoupon(couponInput);
    setApplyingCoupon(false);
    showToast(res.message, res.ok ? "success" : "error");
    if (res.ok) setCouponInput("");
  }

  return (
    <AnimatePresence>
      {isCartOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsCartOpen(false)}
            className="fixed inset-0 z-[70] bg-[#242424]/45 backdrop-blur-[2px]"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            aria-label="Shopping bag drawer"
            className="fixed inset-y-0 right-0 z-[80] flex w-full max-w-md flex-col border-l border-[#E3DCD0] bg-[#F8F6F1] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E3DCD0] px-6 py-5">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-4 w-4 text-[#A77B52]" />
                <h2 className="font-editorial text-2xl font-medium text-[#242424]">
                  Shopping Bag ({cart.itemCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                aria-label="Close shopping bag"
                className="p-1.5 text-[#77736E] transition-colors hover:text-[#242424]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Free Delivery Meter */}
            {cart.items.length > 0 && (
              <div className="border-b border-[#E3DCD0] bg-[#EFE9DE]/70 px-6 py-3.5">
                <p className="text-xs text-[#242424]">
                  {remainingForFree === 0 ? (
                    <span className="font-medium text-[#242424]">
                      Complimentary white-glove delivery unlocked for Addis Ababa.
                    </span>
                  ) : (
                    <span>
                      Add{" "}
                      <strong className="font-semibold text-[#A77B52]">
                        {formatPrice(remainingForFree, currency)}
                      </strong>{" "}
                      more for complimentary Addis Ababa white-glove delivery.
                    </span>
                  )}
                </p>
                <div className="mt-2 h-1.5 w-full overflow-hidden bg-[#E3DCD0]">
                  <div
                    style={{ width: `${progress}%` }}
                    className="h-full bg-[#A77B52] transition-all duration-500"
                  />
                </div>
              </div>
            )}

            {/* Items */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {cart.items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                  <div className="flex h-16 w-16 items-center justify-center border border-[#E3DCD0] bg-[#EFE9DE]">
                    <ShoppingBag className="h-6 w-6 text-[#A77B52]" />
                  </div>
                  <h3 className="mt-5 font-editorial text-2xl text-[#242424]">
                    Your bag is empty
                  </h3>
                  <p className="mt-2 max-w-xs text-sm text-[#77736E]">
                    Explore our sculpted oak, travertine, and bouclé pieces designed for
                    enduring living spaces.
                  </p>
                  <Link
                    href="/shop"
                    onClick={() => setIsCartOpen(false)}
                    className="mt-6 bg-[#242424] px-7 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:bg-[#A77B52]"
                  >
                    Explore Collection
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-[#E3DCD0]">
                  {cart.items.map((item) => (
                    <li key={item.id} className="flex gap-4 py-4">
                      <Link
                        href={`/products/${item.productSlug}`}
                        onClick={() => setIsCartOpen(false)}
                        className="relative h-24 w-20 shrink-0 overflow-hidden border border-[#E3DCD0] bg-[#EFE9DE]"
                      >
                        <Image
                          src={item.imageUrl}
                          alt={item.productName}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      </Link>
                      <div className="flex flex-1 flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              href={`/products/${item.productSlug}`}
                              onClick={() => setIsCartOpen(false)}
                              className="font-editorial text-lg font-medium leading-tight text-[#242424] hover:text-[#A77B52]"
                            >
                              {item.productName}
                            </Link>
                            <button
                              type="button"
                              onClick={() => void removeCartItem(item.id)}
                              aria-label={`Remove ${item.productName}`}
                              className="p-1 text-[#77736E] transition-colors hover:text-red-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          {item.variantName && (
                            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#77736E]">
                              {item.colorHex && (
                                <span
                                  style={{ backgroundColor: item.colorHex }}
                                  className="inline-block h-2.5 w-2.5 rounded-full border border-[#242424]/20"
                                />
                              )}
                              {item.variantName}
                            </p>
                          )}
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="flex items-center border border-[#E3DCD0] bg-[#FFFFFF]">
                            <button
                              type="button"
                              onClick={() =>
                                void updateCartQuantity(item.id, item.quantity - 1)
                              }
                              aria-label="Decrease quantity"
                              className="px-2.5 py-1.5 text-[#242424] hover:bg-[#EFE9DE]"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="min-w-7 text-center text-xs font-medium">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                void updateCartQuantity(item.id, item.quantity + 1)
                              }
                              disabled={item.quantity >= item.maxStock}
                              aria-label="Increase quantity"
                              className="px-2.5 py-1.5 text-[#242424] hover:bg-[#EFE9DE] disabled:opacity-40"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>

                          <span className="text-sm font-semibold text-[#242424]">
                            {formatPrice(item.lineTotal, currency)}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Footer Totals */}
            {cart.items.length > 0 && (
              <div className="border-t border-[#E3DCD0] bg-[#FFFFFF] px-6 py-5">
                {cart.coupon ? (
                  <div className="mb-3 flex items-center justify-between border border-[#A77B52]/30 bg-[#EFE9DE]/60 px-3 py-2 text-xs">
                    <span className="flex items-center gap-1.5 font-medium text-[#242424]">
                      <Tag className="h-3.5 w-3.5 text-[#A77B52]" />
                      Code <strong>{cart.coupon.code}</strong> applied
                    </span>
                    <button
                      type="button"
                      onClick={() => void applyCoupon("")}
                      className="text-[#77736E] underline hover:text-[#242424]"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleCouponSubmit} className="mb-4 flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Promo code (e.g. FURNOVA10)"
                      className="flex-1 border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2 text-xs text-[#242424] placeholder:text-[#77736E] focus:border-[#A77B52] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={applyingCoupon}
                      className="border border-[#242424] px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#242424] transition-colors hover:bg-[#242424] hover:text-white disabled:opacity-50"
                    >
                      Apply
                    </button>
                  </form>
                )}

                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#77736E]">
                    <span>Subtotal</span>
                    <span>{formatPrice(cart.subtotal, currency)}</span>
                  </div>
                  {cart.discountAmount > 0 && (
                    <div className="flex justify-between text-[#A77B52]">
                      <span>Discount</span>
                      <span>-{formatPrice(cart.discountAmount, currency)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#77736E]">
                    <span>Estimated Delivery</span>
                    <span>
                      {cart.isFreeDelivery
                        ? "Complimentary"
                        : formatPrice(cart.deliveryFee, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[#E3DCD0] pt-2.5 text-base font-semibold text-[#242424]">
                    <span>Estimated Total</span>
                    <span>{formatPrice(cart.total, currency)}</span>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <Link
                    href="/cart"
                    onClick={() => setIsCartOpen(false)}
                    className="border border-[#242424] py-3 text-center text-xs font-semibold uppercase tracking-[0.14em] text-[#242424] transition-colors hover:bg-[#EFE9DE]"
                  >
                    View Bag
                  </Link>
                  <Link
                    href="/checkout"
                    onClick={() => setIsCartOpen(false)}
                    className="bg-[#242424] py-3 text-center text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#A77B52]"
                  >
                    Checkout
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
