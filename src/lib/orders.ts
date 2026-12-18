import { prisma } from "./prisma";
import { toNumber } from "./utils";
import { resolveUnitPrice, type SupportedCurrency } from "./currency";
import { calculateDeliveryFee, type DeliveryOptionKey } from "./ethiopia";
import type { Coupon } from "@prisma/client";

export interface CartComputationItem {
  id: string;
  productId: string;
  productSlug: string;
  productName: string;
  sku: string;
  imageUrl: string;
  variantId: string | null;
  variantName: string | null;
  colorHex: string | null;
  quantity: number;
  maxStock: number;
  unitPrice: number;
  compareAtPrice: number | null;
  lineTotal: number;
}

export interface ComputedCartSummary {
  cartId: string | null;
  currency: SupportedCurrency;
  items: CartComputationItem[];
  itemCount: number;
  subtotal: number;
  discountAmount: number;
  coupon: {
    code: string;
    description: string;
    discountType: string;
    discountValue: number;
  } | null;
  deliveryFee: number;
  isFreeDelivery: boolean;
  total: number;
}

export function computeCouponDiscount(
  coupon: {
    discountType: Coupon["discountType"];
    discountValue: unknown;
    minOrderETB: unknown;
  },
  subtotal: number,
  currency: SupportedCurrency
): { discount: number; eligible: boolean; reason?: string } {
  const minOrderETB = coupon.minOrderETB != null ? toNumber(coupon.minOrderETB) : 0;
  const approxSubtotalETB = currency === "USD" ? subtotal * 128 : subtotal;

  if (minOrderETB > 0 && approxSubtotalETB < minOrderETB) {
    return {
      discount: 0,
      eligible: false,
      reason: `Minimum order of ETB ${minOrderETB.toLocaleString()} required for this code.`,
    };
  }

  const val = toNumber(coupon.discountValue);
  let discount = 0;

  if (coupon.discountType === "PERCENTAGE") {
    discount = Math.round(((subtotal * val) / 100) * 100) / 100;
  } else if (coupon.discountType === "FIXED_ETB") {
    discount = currency === "USD" ? Math.round((val / 128) * 100) / 100 : val;
  } else if (coupon.discountType === "FIXED_USD") {
    discount = currency === "ETB" ? Math.round(val * 128) : val;
  }

  discount = Math.min(subtotal, Math.max(0, discount));
  return { discount, eligible: true };
}

export async function validateActiveCoupon(code: string) {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;

  const coupon = await prisma.coupon.findUnique({
    where: { code: normalized },
  });

  if (!coupon || !coupon.isActive) return null;
  const now = new Date();
  if (coupon.startsAt && coupon.startsAt > now) return null;
  if (coupon.expiresAt && coupon.expiresAt < now) return null;
  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) return null;

  return coupon;
}

export async function getCartSummary(
  identity: { userId?: string | null; guestToken?: string | null },
  currencyOverride?: SupportedCurrency,
  deliveryOption: DeliveryOptionKey = "ADDIS_WHITE_GLOVE"
): Promise<ComputedCartSummary> {
  const where = identity.userId
    ? { userId: identity.userId }
    : identity.guestToken
      ? { guestToken: identity.guestToken }
      : null;

  if (!where) {
    return {
      cartId: null,
      currency: currencyOverride ?? "ETB",
      items: [],
      itemCount: 0,
      subtotal: 0,
      discountAmount: 0,
      coupon: null,
      deliveryFee: 0,
      isFreeDelivery: false,
      total: 0,
    };
  }

  const cart = await prisma.cart.findUnique({
    where,
    include: {
      items: {
        orderBy: { createdAt: "asc" },
        include: {
          product: {
            include: {
              images: {
                orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
                take: 1,
              },
            },
          },
          variant: true,
        },
      },
    },
  });

  if (!cart) {
    return {
      cartId: null,
      currency: currencyOverride ?? "ETB",
      items: [],
      itemCount: 0,
      subtotal: 0,
      discountAmount: 0,
      coupon: null,
      deliveryFee: 0,
      isFreeDelivery: false,
      total: 0,
    };
  }

  const currency: SupportedCurrency = currencyOverride ?? cart.currency;
  const items: CartComputationItem[] = [];
  let subtotal = 0;
  let itemCount = 0;

  for (const item of cart.items) {
    if (!item.product.isActive) continue;
    const pricing = resolveUnitPrice(item.product, item.variant, currency);
    const maxStock = item.variant
      ? item.variant.stockQuantity
      : item.product.stockQuantity;
    const lineTotal = Math.round(pricing.price * item.quantity * 100) / 100;

    subtotal += lineTotal;
    itemCount += item.quantity;

    items.push({
      id: item.id,
      productId: item.productId,
      productSlug: item.product.slug,
      productName: item.product.name,
      sku: item.variant?.sku ?? item.product.sku,
      imageUrl:
        item.variant?.imageUrl ||
        item.product.images[0]?.url ||
        "/images/cat-sofas.jpg",
      variantId: item.variantId,
      variantName: item.variant?.name ?? null,
      colorHex: item.variant?.colorHex ?? null,
      quantity: item.quantity,
      maxStock,
      unitPrice: pricing.price,
      compareAtPrice: pricing.compareAtPrice,
      lineTotal,
    });
  }

  subtotal = Math.round(subtotal * 100) / 100;

  let discountAmount = 0;
  let appliedCoupon: ComputedCartSummary["coupon"] = null;
  if (cart.couponCode && items.length > 0) {
    const coupon = await validateActiveCoupon(cart.couponCode);
    if (coupon) {
      const calc = computeCouponDiscount(coupon, subtotal, currency);
      if (calc.eligible) {
        discountAmount = calc.discount;
        appliedCoupon = {
          code: coupon.code,
          description: coupon.description,
          discountType: coupon.discountType,
          discountValue: toNumber(coupon.discountValue),
        };
      }
    }
  }

  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const delivery =
    items.length > 0
      ? calculateDeliveryFee(deliveryOption, discountedSubtotal, currency)
      : { fee: 0, isFree: false };

  const total = Math.round((discountedSubtotal + delivery.fee) * 100) / 100;

  return {
    cartId: cart.id,
    currency,
    items,
    itemCount,
    subtotal,
    discountAmount,
    coupon: appliedCoupon,
    deliveryFee: delivery.fee,
    isFreeDelivery: delivery.isFree,
    total,
  };
}
