import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createUserSession,
  mergeGuestCartToUser,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";
import { loginSchema } from "@/lib/validation";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";
import { apiError, apiOk, handleApiError } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIdentifier(req.headers);
    const rate = checkRateLimit(`auth:login:${ip}`, 12, 60_000);
    if (!rate.allowed) {
      return apiError("Too many login attempts. Please wait a minute and retry.", 429);
    }

    const body = await req.json();
    const parsed = loginSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { email: parsed.email },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        passwordHash: true,
        role: true,
        preferredCurrency: true,
        isActive: true,
      },
    });

    if (!user) {
      return apiError("Invalid email or password.", 401);
    }
    if (!user.isActive) {
      return apiError("This account has been deactivated. Contact concierge support.", 403);
    }

    const valid = await verifyPassword(parsed.password, user.passwordHash);
    if (!valid) {
      return apiError("Invalid email or password.", 401);
    }

    const { jwt, expiresAt } = await createUserSession(user.id);
    await setSessionCookie(jwt, expiresAt);
    await mergeGuestCartToUser(user.id);

    return apiOk({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        preferredCurrency: user.preferredCurrency,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
