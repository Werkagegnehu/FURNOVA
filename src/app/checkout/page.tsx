"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, ShieldCheck, Truck } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { formatPrice } from "@/lib/currency";
import {
  ADDIS_SUB_CITIES,
  DELIVERY_OPTIONS,
  ETHIOPIAN_REGIONS,
  type DeliveryOptionKey,
} from "@/lib/ethiopia";

interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  country: string;
  region: string;
  city: string;
  subCity: string | null;
  streetAddress: string;
  postalCode: string | null;
  deliveryNotes: string | null;
  isDefault: boolean;
}

const PAYMENT_OPTIONS = [
  {
    key: "CHAPA",
    title: "Chapa (Telebirr · CBE Birr · Cards)",
    subtitle: "Ethiopian & international payment checkout verified via Chapa callback.",
  },
  {
    key: "TELEBIRR",
    title: "Telebirr Merchant Pay",
    subtitle: "Direct Ethio Telecom Telebirr H5 merchant checkout with callback verification.",
  },
  {
    key: "STRIPE",
    title: "International Credit / Debit Card",
    subtitle: "Visa, Mastercard & Amex checkout in USD or ETB equivalent.",
  },
  {
    key: "BANK_TRANSFER",
    title: "Bank Deposit (CBE / Dashen Bank)",
    subtitle: "Direct bank transfer verified by our Addis Ababa treasury team.",
  },
  {
    key: "CASH_ON_DELIVERY",
    title: "Pay on White-Glove Delivery (Ethiopia Only)",
    subtitle: "Settle via POS, Telebirr, or cash upon furniture inspection at delivery.",
  },
] as const;

export default function CheckoutPage() {
  const router = useRouter();
  const { user, cart, currency, refreshCart, showToast } = useStore();

  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [country, setCountry] = useState("Ethiopia");
  const [region, setRegion] = useState("Addis Ababa");
  const [city, setCity] = useState("Addis Ababa");
  const [subCity, setSubCity] = useState("Bole");
  const [streetAddress, setStreetAddress] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [deliveryOption, setDeliveryOption] =
    useState<DeliveryOptionKey>("ADDIS_WHITE_GLOVE");
  const [paymentProvider, setPaymentProvider] =
    useState<(typeof PAYMENT_OPTIONS)[number]["key"]>("CHAPA");
  const [saveAddress, setSaveAddress] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!user) return;
    let active = true;

    fetch("/api/account/addresses")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { addresses?: SavedAddress[] } | null) => {
        if (!active) return;
        setCustomerName((prev) => prev || user.name);
        setCustomerEmail((prev) => prev || user.email);
        setCustomerPhone((prev) => prev || user.phone || "");
        if (!data?.addresses?.length) return;
        setSavedAddresses(data.addresses);
        const def =
          data.addresses.find((a) => a.isDefault) ?? data.addresses[0];
        if (def) {
          applyAddress(def);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [user]);

  function applyAddress(addr: SavedAddress) {
    setCustomerName(addr.fullName);
    setCustomerPhone(addr.phone);
    setCountry(addr.country);
    setRegion(addr.region);
    setCity(addr.city);
    setSubCity(addr.subCity || "");
    setStreetAddress(addr.streetAddress);
    setPostalCode(addr.postalCode || "");
    setDeliveryNotes(addr.deliveryNotes || "");
  }

  async function handleDeliveryChange(option: DeliveryOptionKey) {
    setDeliveryOption(option);
    await refreshCart(option);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          country,
          region,
          city,
          subCity,
          streetAddress,
          postalCode,
          deliveryNotes,
          deliveryOption,
          paymentProvider,
          currency,
          couponCode: cart.coupon?.code || "",
          saveAddress: Boolean(user && saveAddress),
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        order?: { orderNumber: string; trackingCode: string };
        payment?: {
          txRef: string;
          checkoutUrl: string | null;
          instructions: string;
        };
      };

      if (!res.ok || !data.order) {
        const msg = data.error || "Unable to complete checkout.";
        setErrorMsg(msg);
        showToast(msg, "error");
        setSubmitting(false);
        return;
      }

      await refreshCart();

      if (data.payment?.checkoutUrl) {
        window.location.href = data.payment.checkoutUrl;
        return;
      }

      const params = new URLSearchParams({
        order: data.order.orderNumber,
        tracking: data.order.trackingCode,
        tx_ref: data.payment?.txRef || "",
        provider: paymentProvider,
      });
      router.push(`/checkout/success?${params.toString()}`);
    } catch {
      setErrorMsg("Network error during checkout. Please try again.");
      setSubmitting(false);
    }
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-editorial text-4xl text-[#242424]">
          Your bag is empty
        </h1>
        <p className="mt-3 text-sm text-[#77736E]">
          Select furniture pieces before proceeding to checkout.
        </p>
        <Link
          href="/shop"
          className="mt-6 inline-block bg-[#242424] px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-white"
        >
          Browse Furniture
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="border-b border-[#E3DCD0] pb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A77B52]">
          Secure Checkout
        </p>
        <h1 className="mt-2 font-editorial text-4xl font-medium text-[#242424]">
          Delivery &amp; Payment
        </h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12"
      >
        {/* Left Form */}
        <div className="space-y-8 lg:col-span-7">
          {errorMsg && (
            <div className="border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
              {errorMsg}
            </div>
          )}

          {savedAddresses.length > 0 && (
            <div className="border border-[#E3DCD0] bg-[#FFFFFF] p-6">
              <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#242424]">
                Saved Addresses
              </h2>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => applyAddress(addr)}
                    className="border border-[#E3DCD0] bg-[#F8F6F1] px-3.5 py-2 text-left text-xs transition-colors hover:border-[#A77B52]"
                  >
                    <p className="font-semibold text-[#242424]">{addr.label}</p>
                    <p className="text-[#77736E]">
                      {addr.city}, {addr.streetAddress}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Customer Contact */}
          <section className="border border-[#E3DCD0] bg-[#FFFFFF] p-6">
            <h2 className="font-editorial text-2xl font-medium text-[#242424]">
              1. Client Information
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#77736E]">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Abebe Bikila"
                  className="mt-1.5 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3.5 py-2.5 text-sm focus:border-[#A77B52] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#77736E]">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="client@example.com"
                  className="mt-1.5 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3.5 py-2.5 text-sm focus:border-[#A77B52] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#77736E]">
                  Phone Number *{" "}
                  <span className="text-[11px]">(+251 9... / 09...)</span>
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+251 911 234 567"
                  className="mt-1.5 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3.5 py-2.5 text-sm focus:border-[#A77B52] focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Shipping Address */}
          <section className="border border-[#E3DCD0] bg-[#FFFFFF] p-6">
            <h2 className="font-editorial text-2xl font-medium text-[#242424]">
              2. Shipping Address
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#77736E]">
                  Country *
                </label>
                <select
                  value={country}
                  onChange={(e) => {
                    const nextCountry = e.target.value;
                    setCountry(nextCountry);
                    if (nextCountry !== "Ethiopia") {
                      setRegion("International");
                      setCity("");
                      setSubCity("");
                      void handleDeliveryChange("INTERNATIONAL_AIR_SEA");
                    } else {
                      setRegion("Addis Ababa");
                      setCity("Addis Ababa");
                      setSubCity("Bole");
                      void handleDeliveryChange("ADDIS_WHITE_GLOVE");
                    }
                  }}
                  className="mt-1.5 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3.5 py-2.5 text-sm focus:border-[#A77B52] focus:outline-none"
                >
                  <option value="Ethiopia">Ethiopia</option>
                  <option value="United States">United States</option>
                  <option value="United Kingdom">United Kingdom</option>
                  <option value="Sweden">Sweden</option>
                  <option value="Germany">Germany</option>
                  <option value="United Arab Emirates">
                    United Arab Emirates
                  </option>
                  <option value="Kenya">Kenya</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#77736E]">
                  Region / State *
                </label>
                {country === "Ethiopia" ? (
                  <select
                    value={region}
                    onChange={(e) => {
                      const nextReg = e.target.value;
                      setRegion(nextReg);
                      if (nextReg === "Addis Ababa") {
                        setCity("Addis Ababa");
                        void handleDeliveryChange("ADDIS_WHITE_GLOVE");
                      } else {
                        void handleDeliveryChange("REGIONAL_FREIGHT");
                      }
                    }}
                    className="mt-1.5 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3.5 py-2.5 text-sm focus:border-[#A77B52] focus:outline-none"
                  >
                    {ETHIOPIAN_REGIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    required
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    placeholder="State / Province"
                    className="mt-1.5 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3.5 py-2.5 text-sm focus:border-[#A77B52] focus:outline-none"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#77736E]">
                  City *
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Addis Ababa"
                  className="mt-1.5 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3.5 py-2.5 text-sm focus:border-[#A77B52] focus:outline-none"
                />
              </div>

              {country === "Ethiopia" && region === "Addis Ababa" ? (
                <div>
                  <label className="block text-xs font-medium text-[#77736E]">
                    Sub-City (Addis Ababa)
                  </label>
                  <select
                    value={subCity}
                    onChange={(e) => setSubCity(e.target.value)}
                    className="mt-1.5 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3.5 py-2.5 text-sm focus:border-[#A77B52] focus:outline-none"
                  >
                    {ADDIS_SUB_CITIES.map((sc) => (
                      <option key={sc} value={sc}>
                        {sc}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-[#77736E]">
                    Postal Code
                  </label>
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="Optional"
                    className="mt-1.5 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3.5 py-2.5 text-sm focus:border-[#A77B52] focus:outline-none"
                  />
                </div>
              )}

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#77736E]">
                  Street Address, Building / Woreda &amp; Landmark *
                </label>
                <input
                  type="text"
                  required
                  value={streetAddress}
                  onChange={(e) => setStreetAddress(e.target.value)}
                  placeholder="Woreda 03, Cameroon St, Residence 14B"
                  className="mt-1.5 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3.5 py-2.5 text-sm focus:border-[#A77B52] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#77736E]">
                  Elevator / Floor / Gate Notes
                </label>
                <textarea
                  rows={2}
                  value={deliveryNotes}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                  placeholder="Helpful details for white-glove furniture placement..."
                  className="mt-1.5 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3.5 py-2.5 text-sm focus:border-[#A77B52] focus:outline-none"
                />
              </div>

              {user && (
                <label className="flex items-center gap-2 text-xs text-[#242424] sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={saveAddress}
                    onChange={(e) => setSaveAddress(e.target.checked)}
                    className="h-4 w-4 accent-[#A77B52]"
                  />
                  Save this address to my account
                </label>
              )}
            </div>
          </section>

          {/* Delivery Options */}
          <section className="border border-[#E3DCD0] bg-[#FFFFFF] p-6">
            <h2 className="font-editorial text-2xl font-medium text-[#242424]">
              3. Delivery Method
            </h2>
            <div className="mt-4 space-y-3">
              {DELIVERY_OPTIONS.map((opt) => {
                const selected = deliveryOption === opt.key;
                return (
                  <label
                    key={opt.key}
                    className={`flex cursor-pointer items-start justify-between gap-4 border p-4 transition-colors ${
                      selected
                        ? "border-[#242424] bg-[#EFE9DE]/45"
                        : "border-[#E3DCD0] hover:border-[#A77B52]"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="deliveryOption"
                        checked={selected}
                        onChange={() => void handleDeliveryChange(opt.key)}
                        className="mt-1 accent-[#A77B52]"
                      />
                      <div>
                        <p className="text-sm font-semibold text-[#242424]">
                          {opt.label}
                        </p>
                        <p className="mt-0.5 text-xs text-[#77736E]">
                          {opt.description}
                        </p>
                        <p className="mt-1 text-[11px] font-medium text-[#A77B52]">
                          Estimated: {opt.etaLabel}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-sm font-semibold text-[#242424]">
                      {formatPrice(
                        currency === "USD" ? opt.feeUSD : opt.feeETB,
                        currency
                      )}
                    </span>
                  </label>
                );
              })}
            </div>
          </section>

          {/* Payment Method */}
          <section className="border border-[#E3DCD0] bg-[#FFFFFF] p-6">
            <h2 className="font-editorial text-2xl font-medium text-[#242424]">
              4. Payment Method
            </h2>
            <div className="mt-4 space-y-3">
              {PAYMENT_OPTIONS.map((opt) => {
                const disabled =
                  opt.key === "CASH_ON_DELIVERY" && country !== "Ethiopia";
                const selected = paymentProvider === opt.key;
                return (
                  <label
                    key={opt.key}
                    className={`flex cursor-pointer items-start gap-3 border p-4 transition-colors ${
                      disabled
                        ? "cursor-not-allowed border-[#E3DCD0] opacity-45"
                        : selected
                          ? "border-[#242424] bg-[#EFE9DE]/45"
                          : "border-[#E3DCD0] hover:border-[#A77B52]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentProvider"
                      disabled={disabled}
                      checked={selected}
                      onChange={() => setPaymentProvider(opt.key)}
                      className="mt-1 accent-[#A77B52]"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[#242424]">
                        {opt.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[#77736E]">
                        {opt.subtitle}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Summary */}
        <aside className="lg:col-span-5">
          <div className="sticky top-28 border border-[#E3DCD0] bg-[#FFFFFF] p-6">
            <h2 className="font-editorial text-2xl font-medium text-[#242424]">
              Order Review
            </h2>

            <ul className="mt-5 divide-y divide-[#E3DCD0] text-sm">
              {cart.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-3 py-3"
                >
                  <div>
                    <p className="font-medium text-[#242424]">
                      {item.productName}{" "}
                      <span className="text-[#77736E]">× {item.quantity}</span>
                    </p>
                    {item.variantName && (
                      <p className="text-xs text-[#77736E]">
                        {item.variantName}
                      </p>
                    )}
                  </div>
                  <span className="font-medium text-[#242424]">
                    {formatPrice(item.lineTotal, currency)}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="mt-4 space-y-2 border-t border-[#E3DCD0] pt-4 text-sm">
              <div className="flex justify-between text-[#77736E]">
                <dt>Subtotal</dt>
                <dd>{formatPrice(cart.subtotal, currency)}</dd>
              </div>
              {cart.discountAmount > 0 && (
                <div className="flex justify-between text-[#A77B52]">
                  <dt>Discount ({cart.coupon?.code})</dt>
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
              <div className="flex justify-between border-t border-[#E3DCD0] pt-3 text-lg font-semibold text-[#242424]">
                <dt>Total</dt>
                <dd>{formatPrice(cart.total, currency)}</dd>
              </div>
            </dl>

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 flex w-full items-center justify-center gap-2 bg-[#242424] py-4 text-xs font-semibold uppercase tracking-[0.18em] text-white transition-colors hover:bg-[#A77B52] disabled:opacity-50"
            >
              <Lock className="h-3.5 w-3.5" />
              {submitting ? "Placing Order..." : "Confirm & Place Order"}
            </button>

            <div className="mt-5 space-y-2 border-t border-[#E3DCD0] pt-4 text-xs text-[#77736E]">
              <p className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#A77B52]" />
                Server-verified pricing, inventory, and payment callbacks.
              </p>
              <p className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-[#A77B52]" />
                Real-time tracking code generated immediately upon confirmation.
              </p>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}
