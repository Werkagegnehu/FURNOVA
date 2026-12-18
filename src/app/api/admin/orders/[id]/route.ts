import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/utils";
import {
  apiError,
  apiOk,
  handleApiError,
  requireAdminUser,
} from "@/lib/api-helpers";

const updateOrderSchema = z.object({
  status: z
    .enum([
      "PENDING_PAYMENT",
      "CONFIRMED",
      "PROCESSING",
      "CRAFTING",
      "OUT_FOR_DELIVERY",
      "DELIVERED",
      "CANCELLED",
    ])
    .optional(),
  paymentStatus: z
    .enum(["UNPAID", "PENDING_VERIFICATION", "PAID", "FAILED", "REFUNDED"])
    .optional(),
  estimatedDeliveryDate: z.string().datetime().nullable().optional(),
  notes: z.string().max(500).nullable().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdminUser();
    if (auth.error) return auth.error;
    const { id } = await context.params;

    const existing = await prisma.order.findUnique({ where: { id } });
    if (!existing) {
      return apiError("Order not found.", 404);
    }

    const body = await req.json();
    const parsed = updateOrderSchema.parse(body);

    const updated = await prisma.order.update({
      where: { id },
      data: {
        ...(parsed.status ? { status: parsed.status } : {}),
        ...(parsed.paymentStatus ? { paymentStatus: parsed.paymentStatus } : {}),
        ...(parsed.estimatedDeliveryDate !== undefined
          ? {
              estimatedDeliveryDate: parsed.estimatedDeliveryDate
                ? new Date(parsed.estimatedDeliveryDate)
                : null,
            }
          : {}),
        ...(parsed.notes !== undefined ? { notes: parsed.notes } : {}),
      },
    });

    return apiOk({
      order: {
        ...updated,
        subtotal: toNumber(updated.subtotal),
        discountAmount: toNumber(updated.discountAmount),
        deliveryFee: toNumber(updated.deliveryFee),
        taxAmount: toNumber(updated.taxAmount),
        totalAmount: toNumber(updated.totalAmount),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
