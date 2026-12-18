import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { toNumber } from "@/lib/utils";
import { apiError, apiOk, handleApiError } from "@/lib/api-helpers";

export async function GET(req: NextRequest) {
  try {
    const ref = req.nextUrl.searchParams.get("ref")?.trim();
    const email = req.nextUrl.searchParams.get("email")?.trim().toLowerCase();

    if (!ref) {
      return apiError("Order number or tracking code is required.", 400);
    }

    const user = await getCurrentUser();

    const order = await prisma.order.findFirst({
      where: {
        OR: [
          { orderNumber: { equals: ref, mode: "insensitive" } },
          { trackingCode: { equals: ref, mode: "insensitive" } },
        ],
      },
      include: {
        items: true,
        payments: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    if (!order) {
      return apiError("No order matched that reference.", 404);
    }

    const isOwner =
      (user && (user.role === "ADMIN" || order.userId === user.id)) ||
      (email && order.customerEmail.toLowerCase() === email);

    if (!isOwner) {
      return apiError(
        "Please provide the email address used at checkout to verify order tracking access.",
        403
      );
    }

    return apiOk({
      order: {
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
        estimatedDeliveryDate: order.estimatedDeliveryDate?.toISOString() ?? null,
        createdAt: order.createdAt.toISOString(),
        shippingAddress: order.shippingAddress,
        items: order.items.map((item) => ({
          id: item.id,
          productName: item.productName,
          productSlug: item.productSlug,
          variantName: item.variantName,
          imageUrl: item.imageUrl,
          quantity: item.quantity,
          unitPrice: toNumber(item.unitPrice),
          lineTotal: toNumber(item.lineTotal),
        })),
        latestPayment: order.payments[0]
          ? {
              provider: order.payments[0].provider,
              status: order.payments[0].status,
              txRef: order.payments[0].txRef,
              verifiedAt: order.payments[0].verifiedAt?.toISOString() ?? null,
            }
          : null,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
