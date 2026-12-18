import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PRODUCT_CARD_INCLUDE, serializeProduct } from "@/lib/catalog";
import { toNumber } from "@/lib/utils";
import { AccountPortalClient } from "@/components/account/AccountPortalClient";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/account");
  }

  const [orders, addresses, wishlist] = await Promise.all([
    prisma.order.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: { items: true },
    }),
    prisma.address.findMany({
      where: { userId: user.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    }),
    prisma.wishlist.findUnique({
      where: { userId: user.id },
      include: {
        items: {
          orderBy: { createdAt: "desc" },
          include: { product: { include: PRODUCT_CARD_INCLUDE } },
        },
      },
    }),
  ]);

  const serializedOrders = orders.map((order) => ({
    id: order.id,
    orderNumber: order.orderNumber,
    trackingCode: order.trackingCode,
    status: order.status,
    paymentStatus: order.paymentStatus,
    deliveryOption: order.deliveryOption,
    currency: order.currency,
    subtotal: toNumber(order.subtotal),
    discountAmount: toNumber(order.discountAmount),
    deliveryFee: toNumber(order.deliveryFee),
    totalAmount: toNumber(order.totalAmount),
    shippingAddress: order.shippingAddress as Record<string, string | null>,
    createdAt: order.createdAt.toISOString(),
    items: order.items.map((item) => ({
      id: item.id,
      productName: item.productName,
      productSlug: item.productSlug,
      variantName: item.variantName,
      quantity: item.quantity,
      unitPrice: toNumber(item.unitPrice),
      lineTotal: toNumber(item.lineTotal),
    })),
  }));

  const serializedWishlist = (wishlist?.items ?? [])
    .filter((i) => i.product.isActive)
    .map((i) => serializeProduct(i.product));

  return (
    <Suspense fallback={<div className="p-16 text-center text-sm">Loading account...</div>}>
      <AccountPortalClient
        initialUser={user}
        initialOrders={serializedOrders}
        initialAddresses={addresses}
        initialWishlist={serializedWishlist}
      />
    </Suspense>
  );
}
