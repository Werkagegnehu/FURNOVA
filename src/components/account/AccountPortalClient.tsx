"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Heart,
  LogOut,
  MapPin,
  Package,
  Plus,
  ShieldCheck,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import type { SerializedProduct } from "@/lib/catalog";
import { formatPrice, type SupportedCurrency } from "@/lib/currency";
import { ADDIS_SUB_CITIES, ETHIOPIAN_REGIONS } from "@/lib/ethiopia";
import { formatDate } from "@/lib/utils";
import { useStore } from "@/components/providers/StoreProvider";
import { ProductCard } from "@/components/shop/ProductCard";

interface AccountOrder {
  id: string;
  orderNumber: string;
  trackingCode: string;
  status: string;
  paymentStatus: string;
  deliveryOption: string;
  currency: SupportedCurrency;
  subtotal: number;
  discountAmount: number;
  deliveryFee: number;
  totalAmount: number;
  shippingAddress: Record<string, string | null>;
  createdAt: string;
  items: Array<{
    id: string;
    productName: string;
    productSlug: string;
    variantName: string | null;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
}

interface AccountAddress {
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
  isDefault: boolean;
}

export function AccountPortalClient({
  initialUser,
  initialOrders,
  initialAddresses,
  initialWishlist,
}: {
  initialUser: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    role: "CUSTOMER" | "ADMIN";
    preferredCurrency: SupportedCurrency;
  };
  initialOrders: AccountOrder[];
  initialAddresses: AccountAddress[];
  initialWishlist: SerializedProduct[];
}) {
  const router = useRouter();
  const sp = useSearchParams();
  const { refreshAuth, setCurrency, showToast } = useStore();

  const initialTab = (sp.get("tab") as "profile" | "orders" | "addresses" | "wishlist") || "orders";
  const [tab, setTab] = useState<"profile" | "orders" | "addresses" | "wishlist">(initialTab);

  const [name, setName] = useState(initialUser.name);
  const [phone, setPhone] = useState(initialUser.phone || "");
  const [prefCurrency, setPrefCurrency] = useState<SupportedCurrency>(
    initialUser.preferredCurrency
  );
  const [savingProfile, setSavingProfile] = useState(false);

  const [orders] = useState<AccountOrder[]>(initialOrders);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(
    initialOrders[0]?.id ?? null
  );

  const [addresses, setAddresses] = useState<AccountAddress[]>(initialAddresses);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addrLabel, setAddrLabel] = useState("Home");
  const [addrFullName, setAddrFullName] = useState(initialUser.name);
  const [addrPhone, setAddrPhone] = useState(initialUser.phone || "");
  const [addrCountry, setAddrCountry] = useState("Ethiopia");
  const [addrRegion, setAddrRegion] = useState("Addis Ababa");
  const [addrCity, setAddrCity] = useState("Addis Ababa");
  const [addrSubCity, setAddrSubCity] = useState("Bole");
  const [addrStreet, setAddrStreet] = useState("");
  const [addrDefault, setAddrDefault] = useState(true);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    await refreshAuth();
    showToast("Signed out safely.", "info");
    router.push("/");
  }

  async function handleProfileSave(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          preferredCurrency: prefCurrency,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast(data.error || "Could not save profile.", "error");
        return;
      }
      setCurrency(prefCurrency);
      await refreshAuth();
      showToast("Profile updated.", "success");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleCreateAddress(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/account/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        label: addrLabel,
        fullName: addrFullName,
        phone: addrPhone,
        country: addrCountry,
        region: addrRegion,
        city: addrCity,
        subCity: addrSubCity,
        streetAddress: addrStreet,
        isDefault: addrDefault,
      }),
    });
    const data = (await res.json()) as {
      address?: AccountAddress;
      error?: string;
    };
    if (!res.ok || !data.address) {
      showToast(data.error || "Invalid address.", "error");
      return;
    }
    setAddresses((prev) => [
      data.address!,
      ...(data.address!.isDefault
        ? prev.map((a) => ({ ...a, isDefault: false }))
        : prev),
    ]);
    setAddrStreet("");
    setShowAddressForm(false);
    showToast("Address saved.", "success");
  }

  async function handleDeleteAddress(id: string) {
    const res = await fetch(`/api/account/addresses/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      showToast("Address removed.", "info");
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E3DCD0] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A77B52]">
            Collector Account
          </p>
          <h1 className="mt-2 font-editorial text-4xl font-medium text-[#242424]">
            Welcome, {initialUser.name}
          </h1>
          <p className="mt-1 text-xs text-[#77736E]">{initialUser.email}</p>
        </div>

        <div className="flex flex-wrap gap-3">
          {initialUser.role === "ADMIN" && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 border border-[#A77B52] bg-[#EFE9DE] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#242424] hover:bg-[#A77B52] hover:text-white"
            >
              <ShieldCheck className="h-4 w-4" />
              Open Admin Dashboard
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 border border-[#E3DCD0] bg-[#FFFFFF] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#242424] hover:border-[#242424]"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <nav className="flex flex-row gap-2 overflow-x-auto lg:flex-col">
            {[
              { id: "orders", label: `Orders (${orders.length})`, icon: Package },
              {
                id: "addresses",
                label: `Addresses (${addresses.length})`,
                icon: MapPin,
              },
              {
                id: "wishlist",
                label: `Wishlist (${initialWishlist.length})`,
                icon: Heart,
              },
              { id: "profile", label: "Profile & Preferences", icon: UserIcon },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    setTab(item.id as "profile" | "orders" | "addresses" | "wishlist")
                  }
                  className={`flex shrink-0 items-center gap-2.5 border px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.12em] transition-colors ${
                    active
                      ? "border-[#242424] bg-[#242424] text-white"
                      : "border-[#E3DCD0] bg-[#FFFFFF] text-[#242424] hover:border-[#A77B52]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="lg:col-span-9">
          {/* ORDERS TAB */}
          {tab === "orders" && (
            <div className="space-y-4">
              {orders.length === 0 ? (
                <div className="border border-[#E3DCD0] bg-[#FFFFFF] p-10 text-center">
                  <p className="font-editorial text-2xl text-[#242424]">
                    No orders placed yet
                  </p>
                  <Link
                    href="/shop"
                    className="mt-4 inline-block bg-[#242424] px-6 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-white"
                  >
                    Browse Furniture
                  </Link>
                </div>
              ) : (
                orders.map((order) => {
                  const expanded = expandedOrderId === order.id;
                  return (
                    <div
                      key={order.id}
                      className="border border-[#E3DCD0] bg-[#FFFFFF] p-6"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A77B52]">
                            {order.orderNumber} · {order.trackingCode}
                          </p>
                          <p className="mt-1 text-sm text-[#77736E]">
                            Placed {formatDate(order.createdAt)} ·{" "}
                            <strong className="text-[#242424]">
                              {order.status.replace(/_/g, " ")}
                            </strong>{" "}
                            · Payment: {order.paymentStatus.replace(/_/g, " ")}
                          </p>
                        </div>

                        <div className="flex items-center gap-4">
                          <span className="text-base font-semibold text-[#242424]">
                            {formatPrice(order.totalAmount, order.currency)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedOrderId(expanded ? null : order.id)
                            }
                            className="border border-[#E3DCD0] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider hover:border-[#242424]"
                          >
                            {expanded ? "Hide Details" : "View Details"}
                          </button>
                        </div>
                      </div>

                      {expanded && (
                        <div className="mt-5 border-t border-[#E3DCD0] pt-4 text-sm">
                          <ul className="divide-y divide-[#E3DCD0]">
                            {order.items.map((item) => (
                              <li
                                key={item.id}
                                className="flex justify-between py-2.5"
                              >
                                <Link
                                  href={`/products/${item.productSlug}`}
                                  className="hover:text-[#A77B52]"
                                >
                                  {item.productName}{" "}
                                  {item.variantName
                                    ? `(${item.variantName})`
                                    : ""}{" "}
                                  × {item.quantity}
                                </Link>
                                <span className="font-medium">
                                  {formatPrice(item.lineTotal, order.currency)}
                                </span>
                              </li>
                            ))}
                          </ul>
                          <div className="mt-4 flex flex-wrap justify-between gap-4 border-t border-[#E3DCD0] pt-3 text-xs text-[#77736E]">
                            <p>
                              Destination:{" "}
                              {order.shippingAddress.streetAddress},{" "}
                              {order.shippingAddress.city},{" "}
                              {order.shippingAddress.country}
                            </p>
                            <Link
                              href={`/track-order?ref=${encodeURIComponent(
                                order.trackingCode
                              )}`}
                              className="font-semibold text-[#A77B52] underline"
                            >
                              Track Live Dispatch
                            </Link>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* ADDRESSES TAB */}
          {tab === "addresses" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="font-editorial text-2xl text-[#242424]">
                  Saved Delivery Addresses
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAddressForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 bg-[#242424] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-[#A77B52]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Address
                </button>
              </div>

              {showAddressForm && (
                <form
                  onSubmit={handleCreateAddress}
                  className="grid grid-cols-1 gap-4 border border-[#E3DCD0] bg-[#FFFFFF] p-6 sm:grid-cols-2"
                >
                  <input
                    type="text"
                    required
                    value={addrLabel}
                    onChange={(e) => setAddrLabel(e.target.value)}
                    placeholder="Label (Home / Studio)"
                    className="border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2.5 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={addrFullName}
                    onChange={(e) => setAddrFullName(e.target.value)}
                    placeholder="Recipient full name"
                    className="border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2.5 text-sm"
                  />
                  <input
                    type="tel"
                    required
                    value={addrPhone}
                    onChange={(e) => setAddrPhone(e.target.value)}
                    placeholder="+251 911 234 567"
                    className="border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2.5 text-sm"
                  />
                  <select
                    value={addrCountry}
                    onChange={(e) => setAddrCountry(e.target.value)}
                    className="border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2.5 text-sm"
                  >
                    <option value="Ethiopia">Ethiopia</option>
                    <option value="United States">United States</option>
                    <option value="United Kingdom">United Kingdom</option>
                    <option value="Sweden">Sweden</option>
                  </select>
                  {addrCountry === "Ethiopia" ? (
                    <select
                      value={addrRegion}
                      onChange={(e) => setAddrRegion(e.target.value)}
                      className="border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2.5 text-sm"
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
                      value={addrRegion}
                      onChange={(e) => setAddrRegion(e.target.value)}
                      placeholder="Region / State"
                      className="border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2.5 text-sm"
                    />
                  )}
                  <input
                    type="text"
                    required
                    value={addrCity}
                    onChange={(e) => setAddrCity(e.target.value)}
                    placeholder="City"
                    className="border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2.5 text-sm"
                  />
                  {addrCountry === "Ethiopia" && addrRegion === "Addis Ababa" && (
                    <select
                      value={addrSubCity}
                      onChange={(e) => setAddrSubCity(e.target.value)}
                      className="border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2.5 text-sm"
                    >
                      {ADDIS_SUB_CITIES.map((sc) => (
                        <option key={sc} value={sc}>
                          {sc}
                        </option>
                      ))}
                    </select>
                  )}
                  <input
                    type="text"
                    required
                    value={addrStreet}
                    onChange={(e) => setAddrStreet(e.target.value)}
                    placeholder="Street address / House # / Landmark"
                    className="border border-[#E3DCD0] bg-[#F8F6F1] px-3 py-2.5 text-sm sm:col-span-2"
                  />
                  <label className="flex items-center gap-2 text-xs sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={addrDefault}
                      onChange={(e) => setAddrDefault(e.target.checked)}
                      className="accent-[#A77B52]"
                    />
                    Set as default address
                  </label>
                  <button
                    type="submit"
                    className="bg-[#242424] py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white sm:col-span-2"
                  >
                    Save Address
                  </button>
                </form>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {addresses.map((addr) => (
                  <div
                    key={addr.id}
                    className="flex flex-col justify-between border border-[#E3DCD0] bg-[#FFFFFF] p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-[#A77B52]">
                          {addr.label} {addr.isDefault ? "· Default" : ""}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleDeleteAddress(addr.id)}
                          aria-label="Delete address"
                          className="text-[#77736E] hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="mt-2 font-medium text-[#242424]">
                        {addr.fullName}
                      </p>
                      <p className="mt-1 text-xs text-[#77736E]">
                        {addr.streetAddress}
                        {addr.subCity ? `, ${addr.subCity}` : ""}
                      </p>
                      <p className="text-xs text-[#77736E]">
                        {addr.city}, {addr.region}, {addr.country}
                      </p>
                      <p className="mt-1 text-xs text-[#77736E]">{addr.phone}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* WISHLIST TAB */}
          {tab === "wishlist" && (
            <div>
              {initialWishlist.length === 0 ? (
                <div className="border border-[#E3DCD0] bg-[#FFFFFF] p-10 text-center">
                  <p className="font-editorial text-2xl text-[#242424]">
                    Your wishlist is empty
                  </p>
                  <Link
                    href="/shop"
                    className="mt-4 inline-block bg-[#242424] px-6 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-white"
                  >
                    Discover Furniture
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {initialWishlist.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PROFILE TAB */}
          {tab === "profile" && (
            <form
              onSubmit={handleProfileSave}
              className="max-w-xl space-y-4 border border-[#E3DCD0] bg-[#FFFFFF] p-6 sm:p-8"
            >
              <h2 className="font-editorial text-2xl text-[#242424]">
                Profile &amp; Currency Preferences
              </h2>
              <div>
                <label className="block text-xs font-medium text-[#77736E]">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#77736E]">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+251 9..."
                  className="mt-1.5 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#77736E]">
                  Preferred Display Currency
                </label>
                <select
                  value={prefCurrency}
                  onChange={(e) =>
                    setPrefCurrency(e.target.value as SupportedCurrency)
                  }
                  className="mt-1.5 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3.5 py-2.5 text-sm"
                >
                  <option value="ETB">Ethiopian Birr (ETB)</option>
                  <option value="USD">US Dollar (USD)</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="bg-[#242424] px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-[#A77B52] disabled:opacity-50"
              >
                {savingProfile ? "Saving..." : "Save Changes"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
