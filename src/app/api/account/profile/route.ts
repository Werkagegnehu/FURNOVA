import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { profileUpdateSchema } from "@/lib/validation";
import { normalizePhoneNumber } from "@/lib/ethiopia";
import {
  apiError,
  apiOk,
  handleApiError,
  requireAuthenticatedUser,
} from "@/lib/api-helpers";

export async function GET() {
  const auth = await requireAuthenticatedUser();
  if (auth.error) return auth.error;

  const user = await prisma.user.findUnique({
    where: { id: auth.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      preferredCurrency: true,
      createdAt: true,
    },
  });

  return apiOk({ user });
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireAuthenticatedUser();
    if (auth.error) return auth.error;

    const body = await req.json();
    const parsed = profileUpdateSchema.parse(body);

    let normalizedPhone: string | null = null;
    if (parsed.phone && parsed.phone.trim().length > 0) {
      const check = normalizePhoneNumber(parsed.phone, "Ethiopia");
      if (!check.valid) {
        return apiError(check.error || "Invalid phone number", 400);
      }
      normalizedPhone = check.normalized;
    }

    const updated = await prisma.user.update({
      where: { id: auth.user.id },
      data: {
        name: parsed.name,
        phone: normalizedPhone,
        ...(parsed.preferredCurrency
          ? { preferredCurrency: parsed.preferredCurrency }
          : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        preferredCurrency: true,
      },
    });

    return apiOk({ user: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
