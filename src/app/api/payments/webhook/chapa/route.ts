import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  verifyChapaTransactionServerSide,
  verifyChapaWebhookSignature,
} from "@/lib/payments";
import { toNumber } from "@/lib/utils";
import { apiError, apiOk, handleApiError } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature =
      req.headers.get("chapa-signature") ||
      req.headers.get("x-chapa-signature");

    if (!verifyChapaWebhookSignature(rawBody, signature)) {
      return apiError("Invalid Chapa webhook signature.", 401);
    }

    const payload = JSON.parse(rawBody) as {
      tx_ref?: string;
      trx_ref?: string;
      status?: string;
    };
    const txRef = payload.tx_ref || payload.trx_ref;
    if (!txRef) {
      return apiError("Missing tx_ref in callback payload.", 400);
    }

    const payment = await prisma.payment.findUnique({
      where: { txRef },
      include: { order: true },
    });
    if (!payment) {
      return apiError("Payment record not found.", 404);
    }

    const verification = await verifyChapaTransactionServerSide(txRef);
    const expectedAmount = toNumber(payment.amount);
    const amountsMatch =
      verification.amount !== null &&
      Math.abs(verification.amount - expectedAmount) < 0.01;
    const currencyMatches =
      verification.currency?.toUpperCase() === payment.currency;

    if (!verification.verified || !amountsMatch || !currencyMatches) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: "FAILED",
          callbackPayload: verification.payload as object,
        },
      });
      return apiError("Server-side Chapa verification failed.", 400);
    }

    await prisma.$transaction([
      prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: "VERIFIED",
          providerTransactionId: verification.providerTransactionId,
          callbackPayload: verification.payload as object,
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

    return apiOk({ received: true, verified: true });
  } catch (error) {
    return handleApiError(error);
  }
}
