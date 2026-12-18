import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, getOrCreateGuestToken } from "@/lib/auth";
import { parseCurrency } from "@/lib/currency";
import {
  computeCouponDiscount,
  getCartSummary,
  validateActiveCoupon,
} from "@/lib/orders";
import { cartCouponSchema } from "@/lib/validation";
import { apiError, apiOk, handleApiError } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = cartCouponSchema.parse(body);
    const currency = parseCurrency(body?.currency);

    const user = await getCurrentUser();
    const guestToken = user ? null : await getOrCreateGuestToken(false);

    const cart = await prisma.cart.findFirst({
      where: user
        ? { userId: user.id }
        : guestToken
          ? { guestToken }
          : { id: "__none__" },
    });

    if (!cart) {
      return apiError("Add furniture to your bag before applying a code.", 400);
    }

    if (!parsed.code) {
      await prisma.cart.update({
        where: { id: cart.id },
        data: { couponCode: null },
      });
      const summary = await getCartSummary(
        { userId: user?.id, guestToken },
        currency
      );
      return apiOk({ cart: summary, message: "Discount code removed." });
    }

    const coupon = await validateActiveCoupon(parsed.code);
    if (!coupon) {
      return apiError("This discount code is invalid or expired.", 400);
    }

    const preSummary = await getCartSummary(
      { userId: user?.id, guestToken },
      currency
    );
    const check = computeCouponDiscount(coupon, preSummary.subtotal, currency);
    if (!check.eligible) {
      return apiError(check.reason || "Order does not meet coupon requirements.", 400);
    }

    await prisma.cart.update({
      where: { id: cart.id },
      data: { couponCode: coupon.code },
    });

    const updated = await getCartSummary(
      { userId: user?.id, guestToken },
      currency
    );
    return apiOk({
      cart: updated,
      message: `Code ${coupon.code} applied.`,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
