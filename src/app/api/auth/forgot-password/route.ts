import crypto from "crypto";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashToken } from "@/lib/auth";
import { forgotPasswordSchema } from "@/lib/validation";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";
import { apiError, apiOk, handleApiError } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIdentifier(req.headers);
    const rate = checkRateLimit(`auth:forgot:${ip}`, 5, 60_000);
    if (!rate.allowed) {
      return apiError("Too many reset requests. Please try again later.", 429);
    }

    const body = await req.json();
    const parsed = forgotPasswordSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { email: parsed.email },
      select: { id: true, email: true, isActive: true },
    });

    let devResetUrl: string | undefined;

    if (user && user.isActive) {
      const rawToken = crypto.randomBytes(32).toString("hex");
      const tokenHash = hashToken(rawToken);
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      });

      if (process.env.NODE_ENV !== "production") {
        const base =
          process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
        devResetUrl = `${base.replace(/\/$/, "")}/reset-password?token=${rawToken}`;
      }
    }

    return apiOk({
      message:
        "If an account with that email exists, password reset instructions have been issued.",
      ...(devResetUrl ? { devResetUrl } : {}),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
