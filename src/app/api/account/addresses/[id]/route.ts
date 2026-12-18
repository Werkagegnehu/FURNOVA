import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { addressSchema } from "@/lib/validation";
import { normalizePhoneNumber } from "@/lib/ethiopia";
import {
  apiError,
  apiOk,
  handleApiError,
  requireAuthenticatedUser,
} from "@/lib/api-helpers";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuthenticatedUser();
    if (auth.error) return auth.error;
    const { id } = await context.params;

    const existing = await prisma.address.findFirst({
      where: { id, userId: auth.user.id },
    });
    if (!existing) {
      return apiError("Address not found.", 404);
    }

    const body = await req.json();
    const parsed = addressSchema.parse(body);
    const phoneResult = normalizePhoneNumber(parsed.phone, parsed.country);

    const updated = await prisma.$transaction(async (tx) => {
      if (parsed.isDefault) {
        await tx.address.updateMany({
          where: { userId: auth.user.id },
          data: { isDefault: false },
        });
      }
      return tx.address.update({
        where: { id },
        data: {
          label: parsed.label,
          fullName: parsed.fullName,
          phone: phoneResult.normalized,
          country: parsed.country,
          region: parsed.region,
          city: parsed.city,
          subCity: parsed.subCity || null,
          streetAddress: parsed.streetAddress,
          postalCode: parsed.postalCode || null,
          deliveryNotes: parsed.deliveryNotes || null,
          ...(parsed.isDefault !== undefined ? { isDefault: parsed.isDefault } : {}),
        },
      });
    });

    return apiOk({ address: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedUser();
  if (auth.error) return auth.error;
  const { id } = await context.params;

  const existing = await prisma.address.findFirst({
    where: { id, userId: auth.user.id },
  });
  if (!existing) {
    return apiError("Address not found.", 404);
  }

  await prisma.address.delete({ where: { id } });
  return apiOk({ success: true });
}
