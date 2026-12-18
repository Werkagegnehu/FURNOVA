import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/utils";
import { apiOk, handleApiError, requireAdminUser } from "@/lib/api-helpers";

export async function GET() {
  try {
    const auth = await requireAdminUser();
    if (auth.error) return auth.error;

    const orders = await prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        items: true,
        payments: { orderBy: { createdAt: "desc" } },
        user: { select: { id: true, name: true, email: true } },
      },
    });

    return apiOk({
      orders: orders.map((order) => ({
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
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
