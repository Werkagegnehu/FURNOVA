import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { addressSchema } from "@/lib/validation";
import { normalizePhoneNumber } from "@/lib/ethiopia";
import {
  apiOk,
  handleApiError,
  requireAuthenticatedUser,
} from "@/lib/api-helpers";

export async function GET() {
  const auth = await requireAuthenticatedUser();
  if (auth.error) return auth.error;

  const addresses = await prisma.address.findMany({
    where: { userId: auth.user.id },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });

  return apiOk({ addresses });
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuthenticatedUser();
    if (auth.error) return auth.error;

    const body = await req.json();
    const parsed = addressSchema.parse(body);
    const phoneResult = normalizePhoneNumber(parsed.phone, parsed.country);

    const existingCount = await prisma.address.count({
      where: { userId: auth.user.id },
    });
    const shouldBeDefault = parsed.isDefault ?? existingCount === 0;

    const created = await prisma.$transaction(async (tx) => {
      if (shouldBeDefault) {
        await tx.address.updateMany({
          where: { userId: auth.user.id },
          data: { isDefault: false },
        });
      }
      return tx.address.create({
        data: {
          userId: auth.user.id,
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
          isDefault: shouldBeDefault,
        },
      });
    });

    return apiOk({ address: created }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
