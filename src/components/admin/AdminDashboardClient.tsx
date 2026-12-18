"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Box,
  Megaphone,
  Settings,
  ShoppingCart,
  Users,
} from "lucide-react";
import type { SerializedProduct } from "@/lib/catalog";
import { formatPrice } from "@/lib/currency";
import type { StoreConfigValue } from "@/lib/store-settings";
import { formatDate } from "@/lib/utils";
import {
  AdminProductManager,
  type AdminCategory,
} from "./AdminProductManager";
import {
  AdminCustomersPanel,
  AdminMarketingPanel,
  AdminOrdersPanel,
  AdminSettingsPanel,
  type AdminBanner,
  type AdminCoupon,
  type AdminCustomer,
  type AdminInquiryItem,
  type AdminNewsletterItem,
  type AdminOrder,
  type AdminReview,
} from "./AdminOperationsPanels";

interface OverviewData {
  metrics: {
    totalRevenueETB: number;
    totalOrders: number;
    totalCustomers: number;
    totalProducts: number;
    lowStockCount: number;
  };
  salesSeries: Array<{ label: string; revenue: number }>;
  popularProducts: Array<{
    productId: string;
    productName: string;
    unitsSold: number;
    revenue: number;
  }>;
  lowStockAlerts: Array<{
    id: string;
    name: string;
    sku: string;
    stockQuantity: number;
  }>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    customerName: string;
    status: string;
    paymentStatus: string;
    currency: "ETB" | "USD";
    totalAmount: number;
    createdAt: string;
  }>;
}

type AdminTab =
  | "overview"
  | "products"
  | "orders"
  | "customers"
  | "marketing"
  | "settings";

export function AdminDashboardClient({
  adminName,
}: {
  adminName: string;
}) {
  const [tab, setTab] = useState<AdminTab>("overview");
  const [loading, setLoading] = useState(true);

  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [products, setProducts] = useState<SerializedProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [coupons, setCoupons] = useState<AdminCoupon[]>([]);
  const [banners, setBanners] = useState<AdminBanner[]>([]);
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [subscribers, setSubscribers] = useState<AdminNewsletterItem[]>([]);
  const [inquiries, setInquiries] = useState<AdminInquiryItem[]>([]);
  const [settingsData, setSettingsData] = useState<{
    settings: StoreConfigValue;
    integrations: {
      cloudinaryConfigured: boolean;
      payments: Record<string, boolean>;
    };
  } | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [
        ovRes,
        prodRes,
        catRes,
        ordRes,
        custRes,
        coupRes,
        banRes,
        revRes,
        newsRes,
        setRes,
      ] = await Promise.all([
        fetch("/api/admin/overview", { cache: "no-store" }),
        fetch("/api/admin/products", { cache: "no-store" }),
        fetch("/api/admin/categories", { cache: "no-store" }),
        fetch("/api/admin/orders", { cache: "no-store" }),
        fetch("/api/admin/customers", { cache: "no-store" }),
        fetch("/api/admin/coupons", { cache: "no-store" }),
        fetch("/api/admin/banners", { cache: "no-store" }),
        fetch("/api/admin/reviews", { cache: "no-store" }),
        fetch("/api/admin/newsletter", { cache: "no-store" }),
        fetch("/api/admin/settings", { cache: "no-store" }),
      ]);

      if (ovRes.ok) setOverview(await ovRes.json());
      if (prodRes.ok) {
        const d = (await prodRes.json()) as { products: SerializedProduct[] };
        setProducts(d.products);
      }
      if (catRes.ok) {
        const d = (await catRes.json()) as { categories: AdminCategory[] };
        setCategories(d.categories);
      }
      if (ordRes.ok) {
        const d = (await ordRes.json()) as { orders: AdminOrder[] };
        setOrders(d.orders);
      }
      if (custRes.ok) {
        const d = (await custRes.json()) as { customers: AdminCustomer[] };
        setCustomers(d.customers);
      }
      if (coupRes.ok) {
        const d = (await coupRes.json()) as { coupons: AdminCoupon[] };
        setCoupons(d.coupons);
      }
      if (banRes.ok) {
        const d = (await banRes.json()) as { banners: AdminBanner[] };
        setBanners(d.banners);
      }
      if (revRes.ok) {
        const d = (await revRes.json()) as { reviews: AdminReview[] };
        setReviews(d.reviews);
      }
      if (newsRes.ok) {
        const d = (await newsRes.json()) as {
          subscribers: AdminNewsletterItem[];
          inquiries: AdminInquiryItem[];
        };
        setSubscribers(d.subscribers);
        setInquiries(d.inquiries);
      }
      if (setRes.ok) {
        setSettingsData(await setRes.json());
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadAll();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadAll]);

  const maxSeriesRev = Math.max(
    1,
    ...(overview?.salesSeries.map((s) => s.revenue) ?? [1])
  );

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: "overview", label: "Overview", icon: BarChart3 },
    { id: "products", label: "Products & Catalog", icon: Box },
    { id: "orders", label: "Orders & Delivery", icon: ShoppingCart },
    { id: "customers", label: "Customers", icon: Users },
    { id: "marketing", label: "Coupons & Content", icon: Megaphone },
    { id: "settings", label: "Store Settings", icon: Settings },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F6F1] lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full shrink-0 border-b border-[#E3DCD0] bg-[#242424] text-[#F8F6F1] lg:w-64 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between border-b border-[#EFE9DE]/15 px-6 py-5">
          <div>
            <span className="font-editorial text-2xl font-semibold tracking-[0.2em]">
              FURNOVA
            </span>
            <p className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-[#A77B52]">
              Atelier Admin
            </p>
          </div>
        </div>

        <nav className="flex flex-row gap-1 overflow-x-auto p-3 lg:flex-col lg:p-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex shrink-0 items-center gap-3 px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.12em] transition-colors ${
                  active
                    ? "bg-[#A77B52] text-white"
                    : "text-[#EFE9DE]/80 hover:bg-[#FFFFFF]/10 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#EFE9DE]/15 p-4 text-xs">
          <p className="text-[#EFE9DE]/60">Signed in as {adminName}</p>
          <Link
            href="/"
            className="mt-2 inline-flex items-center gap-1.5 text-[#A77B52] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to Storefront
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 lg:p-10">
        {loading && !overview ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-28 animate-pulse border border-[#E3DCD0] bg-[#EFE9DE]"
              />
            ))}
          </div>
        ) : (
          <>
            {tab === "overview" && overview && (
              <div className="space-y-8">
                <div>
                  <h1 className="font-editorial text-4xl text-[#242424]">
                    Atelier Executive Overview
                  </h1>
                  <p className="mt-1 text-xs text-[#77736E]">
                    Live PostgreSQL sales analytics, order pipeline, and stock
                    monitoring.
                  </p>
                </div>

                {/* KPIs */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="border border-[#E3DCD0] bg-[#FFFFFF] p-6">
                    <p className="text-[11px] uppercase tracking-[0.16em] text-[#77736E]">
                      Total Revenue
                    </p>
                    <p className="mt-2 font-editorial text-3xl font-semibold text-[#242424]">
                      {formatPrice(overview.metrics.totalRevenueETB, "ETB")}
                    </p>
                  </div>
                  <div className="border border-[#E3DCD0] bg-[#FFFFFF] p-6">
                    <p className="text-[11px] uppercase tracking-[0.16em] text-[#77736E]">
                      Total Orders
                    </p>
                    <p className="mt-2 font-editorial text-3xl font-semibold text-[#242424]">
                      {overview.metrics.totalOrders}
                    </p>
                  </div>
                  <div className="border border-[#E3DCD0] bg-[#FFFFFF] p-6">
                    <p className="text-[11px] uppercase tracking-[0.16em] text-[#77736E]">
                      Registered Customers
                    </p>
                    <p className="mt-2 font-editorial text-3xl font-semibold text-[#242424]">
                      {overview.metrics.totalCustomers}
                    </p>
                  </div>
                  <div className="border border-[#E3DCD0] bg-[#FFFFFF] p-6">
                    <p className="text-[11px] uppercase tracking-[0.16em] text-[#77736E]">
                      Active Catalog Pieces
                    </p>
                    <p className="mt-2 font-editorial text-3xl font-semibold text-[#242424]">
                      {overview.metrics.totalProducts}
                    </p>
                  </div>
                </div>

                {/* Analytics Chart & Top Products */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <section className="border border-[#E3DCD0] bg-[#FFFFFF] p-6 lg:col-span-7">
                    <h2 className="font-editorial text-2xl text-[#242424]">
                      Sales Revenue Trend
                    </h2>
                    {overview.salesSeries.length === 0 ? (
                      <p className="mt-6 text-sm text-[#77736E]">
                        No sales history recorded yet.
                      </p>
                    ) : (
                      <div className="mt-6 flex h-52 items-end gap-3 border-b border-[#E3DCD0] pb-2">
                        {overview.salesSeries.map((pt) => {
                          const heightPct = Math.max(
                            8,
                            Math.round((pt.revenue / maxSeriesRev) * 100)
                          );
                          return (
                            <div
                              key={pt.label}
                              className="flex flex-1 flex-col items-center gap-2"
                            >
                              <div className="flex h-40 w-full items-end">
                                <div
                                  style={{ height: `${heightPct}%` }}
                                  title={`${pt.label}: ${formatPrice(
                                    pt.revenue,
                                    "ETB"
                                  )}`}
                                  className="w-full bg-[#A77B52] transition-all hover:bg-[#242424]"
                                />
                              </div>
                              <span className="truncate text-[10px] text-[#77736E]">
                                {pt.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  <section className="border border-[#E3DCD0] bg-[#FFFFFF] p-6 lg:col-span-5">
                    <h2 className="font-editorial text-2xl text-[#242424]">
                      Popular Pieces
                    </h2>
                    <ul className="mt-4 divide-y divide-[#E3DCD0] text-sm">
                      {overview.popularProducts.map((p) => (
                        <li
                          key={p.productId}
                          className="flex items-center justify-between py-2.5"
                        >
                          <span className="font-medium text-[#242424]">
                            {p.productName}
                          </span>
                          <span className="text-xs text-[#77736E]">
                            {p.unitsSold} sold
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>
                </div>

                {/* Inventory Alerts & Recent Orders */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <section className="border border-[#E3DCD0] bg-[#FFFFFF] p-6 lg:col-span-5">
                    <h2 className="flex items-center gap-2 font-editorial text-2xl text-[#242424]">
                      <AlertTriangle className="h-4 w-4 text-[#A77B52]" />
                      Low Stock Inventory Alerts
                    </h2>
                    {overview.lowStockAlerts.length === 0 ? (
                      <p className="mt-4 text-xs text-[#77736E]">
                        All pieces are well-stocked.
                      </p>
                    ) : (
                      <ul className="mt-4 divide-y divide-[#E3DCD0] text-xs">
                        {overview.lowStockAlerts.map((item) => (
                          <li
                            key={item.id}
                            className="flex items-center justify-between py-2.5"
                          >
                            <span>
                              <strong>{item.name}</strong> ({item.sku})
                            </span>
                            <span className="bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
                              {item.stockQuantity} left
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  <section className="border border-[#E3DCD0] bg-[#FFFFFF] p-6 lg:col-span-7">
                    <h2 className="font-editorial text-2xl text-[#242424]">
                      Recent Orders
                    </h2>
                    <ul className="mt-4 divide-y divide-[#E3DCD0] text-xs">
                      {overview.recentOrders.map((o) => (
                        <li
                          key={o.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                        >
                          <div>
                            <strong className="text-[#242424]">
                              {o.orderNumber}
                            </strong>{" "}
                            · {o.customerName}
                            <p className="text-[#77736E]">
                              {formatDate(o.createdAt)} · {o.status}
                            </p>
                          </div>
                          <span className="font-semibold">
                            {formatPrice(o.totalAmount, o.currency)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>
                </div>
              </div>
            )}

            {tab === "products" && (
              <AdminProductManager
                products={products}
                categories={categories}
                onReload={loadAll}
              />
            )}

            {tab === "orders" && (
              <AdminOrdersPanel orders={orders} onReload={loadAll} />
            )}

            {tab === "customers" && (
              <AdminCustomersPanel customers={customers} onReload={loadAll} />
            )}

            {tab === "marketing" && (
              <AdminMarketingPanel
                coupons={coupons}
                banners={banners}
                reviews={reviews}
                subscribers={subscribers}
                inquiries={inquiries}
                onReload={loadAll}
              />
            )}

            {tab === "settings" && settingsData && (
              <AdminSettingsPanel
                initialSettings={settingsData.settings}
                integrations={settingsData.integrations}
                onReload={loadAll}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
