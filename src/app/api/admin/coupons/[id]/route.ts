import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { couponSchema } from "@/lib/validation";
import { toNumber } from "@/lib/utils";
import { apiOk, handleApiError, requireAdminUser } from "@/lib/api-helpers";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdminUser();
    if (auth.error) return auth.error;
    const { id } = await context.params;

    const body = await req.json();
    const parsed = couponSchema.partial().parse(body);

    const updated = await prisma.coupon.update({
      where: { id },
      data: {
        ...(parsed.code ? { code: parsed.code } : {}),
        ...(parsed.description ? { description: parsed.description } : {}),
        ...(parsed.discountType ? { discountType: parsed.discountType } : {}),
        ...(parsed.discountValue !== undefined
          ? { discountValue: parsed.discountValue }
          : {}),
        ...(parsed.minOrderETB !== undefined
          ? { minOrderETB: parsed.minOrderETB }
          : {}),
        ...(parsed.maxUses !== undefined ? { maxUses: parsed.maxUses } : {}),
        ...(parsed.expiresAt !== undefined
          ? { expiresAt: parsed.expiresAt ? new Date(parsed.expiresAt) : null }
          : {}),
        ...(parsed.isActive !== undefined ? { isActive: parsed.isActive } : {}),
      },
    });

    return apiOk({
      coupon: {
        ...updated,
        discountValue: toNumber(updated.discountValue),
        minOrderETB:
          updated.minOrderETB != null ? toNumber(updated.minOrderETB) : null,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdminUser();
    if (auth.error) return auth.error;
    const { id } = await context.params;

    await prisma.coupon.delete({ where: { id } });
    return apiOk({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
