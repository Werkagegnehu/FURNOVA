import crypto from "crypto";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/utils";
import { apiError, apiOk, handleApiError } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  try {
    const publicKey = process.env.TELEBIRR_PUBLIC_KEY;
    const appKey = process.env.TELEBIRR_APP_KEY;
    if (!appKey && !publicKey) {
      return apiError("Telebirr verification keys are not configured.", 503);
    }

    const rawBody = await req.text();
    const sigHeader = req.headers.get("x-telebirr-signature");

    if (appKey) {
      if (!sigHeader) {
        return apiError("Missing Telebirr signature header.", 401);
      }
      const expected = crypto
        .createHmac("sha256", appKey)
        .update(rawBody)
        .digest("hex");
      const a = Buffer.from(sigHeader);
      const b = Buffer.from(expected);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return apiError("Invalid Telebirr callback signature.", 401);
      }
    }

    const payload = JSON.parse(rawBody) as {
      outTradeNo?: string;
      tradeNo?: string;
      totalAmount?: string | number;
      tradeStatus?: string;
    };

    if (!payload.outTradeNo) {
      return apiError("Missing outTradeNo reference.", 400);
    }

    const payment = await prisma.payment.findUnique({
      where: { txRef: payload.outTradeNo },
    });
    if (!payment) {
      return apiError("Payment record not found.", 404);
    }

    const expectedAmount = toNumber(payment.amount);
    const paidAmount = Number(payload.totalAmount ?? 0);
    const isValid =
      payload.tradeStatus === "Completed" &&
      Math.abs(paidAmount - expectedAmount) < 0.01;

    if (!isValid) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: "FAILED",
          callbackPayload: payload as object,
        },
      });
      return apiError("Telebirr payment status not completed.", 400);
    }

    await prisma.$transaction([
      prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: "VERIFIED",
          providerTransactionId: payload.tradeNo ?? null,
          callbackPayload: payload as object,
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

    return apiOk({ code: 0, msg: "success" });
  } catch (error) {
    return handleApiError(error);
  }
}
