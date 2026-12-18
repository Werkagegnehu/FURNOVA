import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, hashToken } from "@/lib/auth";
import { resetPasswordSchema } from "@/lib/validation";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";
import { apiError, apiOk, handleApiError } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIdentifier(req.headers);
    const rate = checkRateLimit(`auth:reset:${ip}`, 8, 60_000);
    if (!rate.allowed) {
      return apiError("Too many attempts. Please try again later.", 429);
    }

    const body = await req.json();
    const parsed = resetPasswordSchema.parse(body);
    const tokenHash = hashToken(parsed.token);

    const resetRecord = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      include: { user: { select: { id: true, isActive: true } } },
    });

    if (
      !resetRecord ||
      resetRecord.usedAt !== null ||
      resetRecord.expiresAt <= new Date() ||
      !resetRecord.user.isActive
    ) {
      return apiError("This password reset link is invalid or has expired.", 400);
    }

    const newHash = await hashPassword(parsed.password);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: resetRecord.userId },
        data: { passwordHash: newHash },
      }),
      prisma.passwordResetToken.update({
        where: { id: resetRecord.id },
        data: { usedAt: new Date() },
      }),
      prisma.session.deleteMany({
        where: { userId: resetRecord.userId },
      }),
    ]);

    return apiOk({
      message: "Your password has been updated. Please sign in with your new password.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
