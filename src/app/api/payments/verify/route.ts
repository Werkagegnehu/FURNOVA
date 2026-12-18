import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyChapaTransactionServerSide } from "@/lib/payments";
import { toNumber } from "@/lib/utils";
import { apiError, apiOk, handleApiError } from "@/lib/api-helpers";

const verifySchema = z.object({
  txRef: z.string().trim().min(4),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { txRef } = verifySchema.parse(body);

    const payment = await prisma.payment.findUnique({
      where: { txRef },
      include: { order: true },
    });
    if (!payment) {
      return apiError("Payment transaction not found.", 404);
    }

    if (payment.status === "VERIFIED") {
      return apiOk({
        verified: true,
        paymentStatus: payment.order.paymentStatus,
        orderStatus: payment.order.status,
      });
    }

    if (payment.provider === "CHAPA") {
      const result = await verifyChapaTransactionServerSide(txRef);
      const expectedAmount = toNumber(payment.amount);
      if (
        result.verified &&
        result.amount !== null &&
        Math.abs(result.amount - expectedAmount) < 0.01 &&
        result.currency?.toUpperCase() === payment.currency
      ) {
        await prisma.$transaction([
          prisma.payment.update({
            where: { id: payment.id },
            data: {
              status: "VERIFIED",
              providerTransactionId: result.providerTransactionId,
              callbackPayload: result.payload as object,
              verifiedAt: new Date(),
            },
          }),
          prisma.order.update({
            where: { id: payment.orderId },
            data: {
              paymentStatus: "PAID",
              status: "CONFIRMED",
            },
          }),
        ]);
        return apiOk({
          verified: true,
          paymentStatus: "PAID",
          orderStatus: "CONFIRMED",
        });
      }
      return apiOk({
        verified: false,
        paymentStatus: payment.order.paymentStatus,
        orderStatus: payment.order.status,
        message: "Payment is still awaiting verified gateway confirmation.",
      });
    }

    return apiOk({
      verified: false,
      paymentStatus: payment.order.paymentStatus,
      orderStatus: payment.order.status,
      message: "Awaiting verified provider callback or treasury confirmation.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
