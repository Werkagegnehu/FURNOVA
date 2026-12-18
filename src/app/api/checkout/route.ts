import crypto from "crypto";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, getOrCreateGuestToken } from "@/lib/auth";
import { resolveUnitPrice, type SupportedCurrency } from "@/lib/currency";
import { calculateDeliveryFee, normalizePhoneNumber } from "@/lib/ethiopia";
import { computeCouponDiscount, validateActiveCoupon } from "@/lib/orders";
import { initializePaymentSession } from "@/lib/payments";
import { checkoutSchema } from "@/lib/validation";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";
import {
  generateOrderNumber,
  generateTrackingCode,
  toNumber,
} from "@/lib/utils";
import { apiError, apiOk, handleApiError } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIdentifier(req.headers);
    const rate = checkRateLimit(`checkout:${ip}`, 10, 60_000);
    if (!rate.allowed) {
      return apiError("Too many checkout attempts. Please wait a moment.", 429);
    }

    const body = await req.json();
    const parsed = checkoutSchema.parse(body);

    const user = await getCurrentUser();
    const guestToken = user ? null : await getOrCreateGuestToken(false);

    const cart = await prisma.cart.findFirst({
      where: user
        ? { userId: user.id }
        : guestToken
          ? { guestToken }
          : { id: "__none__" },
      include: {
        items: {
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

    if (!cart || cart.items.length === 0) {
      return apiError("Your shopping cart is empty.", 400);
    }

    const currency: SupportedCurrency = parsed.currency;
    const normalizedPhone = normalizePhoneNumber(
      parsed.customerPhone,
      parsed.country
    ).normalized;

    const activeCouponCode = parsed.couponCode?.trim() || cart.couponCode || "";
    const coupon = activeCouponCode
      ? await validateActiveCoupon(activeCouponCode)
      : null;

    if (parsed.couponCode && !coupon) {
      return apiError("The provided discount code is invalid or expired.", 400);
    }

    const txRef = `FNV-TX-${Date.now()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

    const orderResult = await prisma.$transaction(async (tx) => {
      let subtotal = 0;
      const lineItems: Array<{
        productId: string;
        variantId: string | null;
        productName: string;
        productSlug: string;
        variantName: string | null;
        sku: string;
        imageUrl: string;
        unitPrice: number;
        quantity: number;
        lineTotal: number;
      }> = [];

      for (const cartItem of cart.items) {
        if (!cartItem.product.isActive) {
          throw new Error(`${cartItem.product.name} is no longer available.`);
        }

        if (cartItem.variantId) {
          const updatedVariant = await tx.productVariant.updateMany({
            where: {
              id: cartItem.variantId,
              stockQuantity: { gte: cartItem.quantity },
            },
            data: { stockQuantity: { decrement: cartItem.quantity } },
          });
          if (updatedVariant.count === 0) {
            throw new Error(
              `Insufficient stock for ${cartItem.product.name} (${cartItem.variant?.name ?? ""}).`
            );
          }
        }

        const updatedProduct = await tx.product.updateMany({
          where: {
            id: cartItem.productId,
            stockQuantity: { gte: cartItem.quantity },
          },
          data: { stockQuantity: { decrement: cartItem.quantity } },
        });
        if (updatedProduct.count === 0) {
          throw new Error(`Insufficient stock for ${cartItem.product.name}.`);
        }

        const pricing = resolveUnitPrice(
          cartItem.product,
          cartItem.variant,
          currency
        );
        const lineTotal =
          Math.round(pricing.price * cartItem.quantity * 100) / 100;
        subtotal += lineTotal;

        lineItems.push({
          productId: cartItem.productId,
          variantId: cartItem.variantId,
          productName: cartItem.product.name,
          productSlug: cartItem.product.slug,
          variantName: cartItem.variant?.name ?? null,
          sku: cartItem.variant?.sku ?? cartItem.product.sku,
          imageUrl:
            cartItem.variant?.imageUrl ||
            cartItem.product.images[0]?.url ||
            "/images/cat-sofas.jpg",
          unitPrice: pricing.price,
          quantity: cartItem.quantity,
          lineTotal,
        });
      }

      subtotal = Math.round(subtotal * 100) / 100;

      let discountAmount = 0;
      if (coupon) {
        const calc = computeCouponDiscount(coupon, subtotal, currency);
        if (!calc.eligible) {
          throw new Error(calc.reason || "Coupon minimum order not met.");
        }
        discountAmount = calc.discount;
        await tx.coupon.update({
          where: { id: coupon.id },
          data: { usedCount: { increment: 1 } },
        });
      }

      const discountedSubtotal = Math.max(0, subtotal - discountAmount);
      const delivery = calculateDeliveryFee(
        parsed.deliveryOption,
        discountedSubtotal,
        currency
      );
      const totalAmount =
        Math.round((discountedSubtotal + delivery.fee) * 100) / 100;

      const maxLeadTime = cart.items.reduce(
        (acc, item) => Math.max(acc, item.product.leadTimeDays),
        3
      );
      const estimatedDeliveryDate = new Date(
        Date.now() + (maxLeadTime + 2) * 24 * 60 * 60 * 1000
      );

      const isCod = parsed.paymentProvider === "CASH_ON_DELIVERY";

      const order = await tx.order.create({
        data: {
          orderNumber: generateOrderNumber(),
          trackingCode: generateTrackingCode(),
          userId: user?.id ?? null,
          customerName: parsed.customerName,
          customerEmail: parsed.customerEmail,
          customerPhone: normalizedPhone,
          shippingAddress: {
            country: parsed.country,
            region: parsed.region,
            city: parsed.city,
            subCity: parsed.subCity || null,
            streetAddress: parsed.streetAddress,
            postalCode: parsed.postalCode || null,
            deliveryNotes: parsed.deliveryNotes || null,
          },
          deliveryOption: parsed.deliveryOption,
          currency,
          subtotal,
          discountAmount,
          deliveryFee: delivery.fee,
          taxAmount: 0,
          totalAmount,
          couponId: coupon?.id ?? null,
          couponCode: coupon?.code ?? null,
          status: isCod ? "CONFIRMED" : "PENDING_PAYMENT",
          paymentStatus: isCod ? "UNPAID" : "PENDING_VERIFICATION",
          notes: parsed.deliveryNotes || null,
          estimatedDeliveryDate,
          items: {
            create: lineItems,
          },
        },
        include: { items: true },
      });

      if (user && parsed.saveAddress) {
        const existingCount = await tx.address.count({
          where: { userId: user.id },
        });
        await tx.address.create({
          data: {
            userId: user.id,
            label: "Checkout",
            fullName: parsed.customerName,
            phone: normalizedPhone,
            country: parsed.country,
            region: parsed.region,
            city: parsed.city,
            subCity: parsed.subCity || null,
            streetAddress: parsed.streetAddress,
            postalCode: parsed.postalCode || null,
            deliveryNotes: parsed.deliveryNotes || null,
            isDefault: existingCount === 0,
          },
        });
      }

      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      await tx.cart.update({
        where: { id: cart.id },
        data: { couponCode: null },
      });

      return order;
    });

    const paymentInit = await initializePaymentSession({
      orderNumber: orderResult.orderNumber,
      txRef,
      amount: toNumber(orderResult.totalAmount),
      currency: orderResult.currency,
      customerEmail: orderResult.customerEmail,
      customerName: orderResult.customerName,
      customerPhone: orderResult.customerPhone,
      provider: parsed.paymentProvider,
    });

    const paymentRecord = await prisma.payment.create({
      data: {
        orderId: orderResult.id,
        provider: parsed.paymentProvider,
        txRef,
        amount: orderResult.totalAmount,
        currency: orderResult.currency,
        status: paymentInit.status,
        checkoutUrl: paymentInit.checkoutUrl,
      },
    });

    return apiOk(
      {
        order: {
          id: orderResult.id,
          orderNumber: orderResult.orderNumber,
          trackingCode: orderResult.trackingCode,
          status: orderResult.status,
          paymentStatus: orderResult.paymentStatus,
          currency: orderResult.currency,
          subtotal: toNumber(orderResult.subtotal),
          discountAmount: toNumber(orderResult.discountAmount),
          deliveryFee: toNumber(orderResult.deliveryFee),
          totalAmount: toNumber(orderResult.totalAmount),
          estimatedDeliveryDate:
            orderResult.estimatedDeliveryDate?.toISOString() ?? null,
          items: orderResult.items.map((item) => ({
            ...item,
            unitPrice: toNumber(item.unitPrice),
            lineTotal: toNumber(item.lineTotal),
          })),
        },
        payment: {
          id: paymentRecord.id,
          provider: paymentRecord.provider,
          txRef: paymentRecord.txRef,
          status: paymentRecord.status,
          checkoutUrl: paymentInit.checkoutUrl,
          configured: paymentInit.configured,
          instructions: paymentInit.instructions,
        },
      },
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
