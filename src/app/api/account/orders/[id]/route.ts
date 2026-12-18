import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/utils";
import { apiError, apiOk, requireAuthenticatedUser } from "@/lib/api-helpers";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedUser();
  if (auth.error) return auth.error;
  const { id } = await context.params;

  const order = await prisma.order.findFirst({
    where: {
      OR: [{ id }, { orderNumber: id }],
      ...(auth.user.role === "ADMIN" ? {} : { userId: auth.user.id }),
    },
    include: {
      items: true,
      payments: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!order) {
    return apiError("Order not found.", 404);
  }

  return apiOk({
    order: {
      ...order,
      subtotal: toNumber(order.subtotal),
      discountAmount: toNumber(order.discountAmount),
      deliveryFee: toNumber(order.deliveryFee),
      taxAmount: toNumber(order.taxAmount),
      totalAmount: toNumber(order.totalAmount),
      items: order.items.map((item) => ({
        ...item,
        unitPrice: toNumber(item.unitPrice),
        lineTotal: toNumber(item.lineTotal),
      })),
      payments: order.payments.map((payment) => ({
        ...payment,
        amount: toNumber(payment.amount),
      })),
    },
  });
}
