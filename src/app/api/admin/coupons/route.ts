import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { couponSchema } from "@/lib/validation";
import { toNumber } from "@/lib/utils";
import { apiOk, handleApiError, requireAdminUser } from "@/lib/api-helpers";

export async function GET() {
  try {
    const auth = await requireAdminUser();
    if (auth.error) return auth.error;

    const coupons = await prisma.coupon.findMany({
      orderBy: { createdAt: "desc" },
    });

    return apiOk({
      coupons: coupons.map((c) => ({
        ...c,
        discountValue: toNumber(c.discountValue),
        minOrderETB: c.minOrderETB != null ? toNumber(c.minOrderETB) : null,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAdminUser();
    if (auth.error) return auth.error;

    const body = await req.json();
    const parsed = couponSchema.parse(body);

    const coupon = await prisma.coupon.create({
      data: {
        code: parsed.code,
        description: parsed.description,
        discountType: parsed.discountType,
        discountValue: parsed.discountValue,
        minOrderETB: parsed.minOrderETB ?? null,
        maxUses: parsed.maxUses ?? null,
        expiresAt: parsed.expiresAt ? new Date(parsed.expiresAt) : null,
        isActive: parsed.isActive,
      },
    });

    return apiOk(
      {
        coupon: {
          ...coupon,
          discountValue: toNumber(coupon.discountValue),
          minOrderETB:
            coupon.minOrderETB != null ? toNumber(coupon.minOrderETB) : null,
        },
      },
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
