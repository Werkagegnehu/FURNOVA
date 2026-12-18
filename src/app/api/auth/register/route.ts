import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createUserSession,
  hashPassword,
  mergeGuestCartToUser,
  setSessionCookie,
} from "@/lib/auth";
import { registerSchema } from "@/lib/validation";
import { normalizePhoneNumber } from "@/lib/ethiopia";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";
import { apiError, apiOk, handleApiError } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIdentifier(req.headers);
    const rate = checkRateLimit(`auth:register:${ip}`, 8, 60_000);
    if (!rate.allowed) {
      return apiError("Too many registration attempts. Please try again shortly.", 429);
    }

    const body = await req.json();
    const parsed = registerSchema.parse(body);

    let normalizedPhone: string | null = null;
    if (parsed.phone && parsed.phone.trim().length > 0) {
      const phoneCheck = normalizePhoneNumber(parsed.phone, "Ethiopia");
      if (!phoneCheck.valid) {
        return apiError(phoneCheck.error || "Invalid phone number", 400);
      }
      normalizedPhone = phoneCheck.normalized;
    }

    const existing = await prisma.user.findUnique({
      where: { email: parsed.email },
      select: { id: true },
    });
    if (existing) {
      return apiError("An account with this email already exists.", 409);
    }

    const passwordHash = await hashPassword(parsed.password);
    const user = await prisma.user.create({
      data: {
        name: parsed.name,
        email: parsed.email,
        phone: normalizedPhone,
        passwordHash,
        role: "CUSTOMER",
        accounts: {
          create: {
            provider: "credentials",
            providerAccountId: parsed.email,
            type: "credentials",
          },
        },
        wishlist: {
          create: {},
        },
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

    const { jwt, expiresAt } = await createUserSession(user.id);
    await setSessionCookie(jwt, expiresAt);
    await mergeGuestCartToUser(user.id);

    return apiOk({ user }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
