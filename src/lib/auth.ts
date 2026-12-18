import crypto from "crypto";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies, headers } from "next/headers";
import { prisma } from "./prisma";
import type { UserRole, Currency } from "@prisma/client";

export const SESSION_COOKIE_NAME = "furnova_session";
export const GUEST_COOKIE_NAME = "furnova_guest";
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7; // 7 days

const globalForAuth = globalThis as unknown as {
  __furnovaDevAuthSecret?: Uint8Array;
};

function getJwtSecret(): Uint8Array {
  const configured = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (configured && configured.length >= 16) {
    return new TextEncoder().encode(configured);
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "AUTH_SECRET environment variable must be set (minimum 16 characters) in production."
    );
  }
  if (!globalForAuth.__furnovaDevAuthSecret) {
    globalForAuth.__furnovaDevAuthSecret = crypto.randomBytes(32);
  }
  return globalForAuth.__furnovaDevAuthSecret;
}

export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  passwordHash: string
): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  preferredCurrency: Currency;
  isActive: boolean;
}

export async function createUserSession(userId: string): Promise<{
  jwt: string;
  expiresAt: Date;
}> {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_DURATION_SECONDS * 1000);

  let userAgent: string | null = null;
  let ipAddress: string | null = null;
  try {
    const reqHeaders = await headers();
    userAgent = reqHeaders.get("user-agent")?.slice(0, 250) ?? null;
    ipAddress =
      reqHeaders.get("x-forwarded-for")?.split(",")[0].trim() ??
      reqHeaders.get("x-real-ip") ??
      null;
  } catch {
    // Invoked outside request context (e.g. seed/test)
  }

  await prisma.session.create({
    data: {
      userId,
      tokenHash,
      userAgent,
      ipAddress,
      expiresAt,
    },
  });

  const jwt = await new SignJWT({ sub: userId, sid: rawToken })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(getJwtSecret());

  return { jwt, expiresAt };
}

export async function setSessionCookie(jwt: string, expiresAt: Date) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, jwt, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getOrCreateGuestToken(createIfMissing = false): Promise<string | null> {
  const cookieStore = await cookies();
  const existing = cookieStore.get(GUEST_COOKIE_NAME)?.value;
  if (existing && /^[a-f0-9-]{16,64}$/i.test(existing)) {
    return existing;
  }
  if (!createIfMissing) return null;

  const fresh = crypto.randomUUID();
  cookieStore.set(GUEST_COOKIE_NAME, fresh, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return fresh;
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const { payload } = await jwtVerify(token, getJwtSecret());
    const userId = typeof payload.sub === "string" ? payload.sub : null;
    const rawSid = typeof payload.sid === "string" ? payload.sid : null;
    if (!userId || !rawSid) return null;

    const tokenHash = hashToken(rawSid);
    const session = await prisma.session.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            role: true,
            preferredCurrency: true,
            isActive: true,
          },
        },
      },
    });

    if (!session || session.userId !== userId) return null;
    if (session.expiresAt <= new Date()) {
      await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
      return null;
    }
    if (!session.user.isActive) return null;

    return session.user;
  } catch {
    return null;
  }
}

export async function revokeCurrentSession() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return;
    const { payload } = await jwtVerify(token, getJwtSecret());
    const rawSid = typeof payload.sid === "string" ? payload.sid : null;
    if (rawSid) {
      await prisma.session
        .deleteMany({ where: { tokenHash: hashToken(rawSid) } })
        .catch(() => {});
    }
  } catch {
    // Ignore invalid tokens on logout
  } finally {
    await clearSessionCookie();
  }
}

export async function mergeGuestCartToUser(userId: string) {
  const cookieStore = await cookies();
  const guestToken = cookieStore.get(GUEST_COOKIE_NAME)?.value;
  if (!guestToken) return;

  const guestCart = await prisma.cart.findUnique({
    where: { guestToken },
    include: { items: true },
  });
  if (!guestCart || guestCart.items.length === 0) return;

  const userCart = await prisma.cart.upsert({
    where: { userId },
    create: { userId, currency: guestCart.currency, couponCode: guestCart.couponCode },
    update: {},
    include: { items: true },
  });

  for (const item of guestCart.items) {
    const existing = userCart.items.find(
      (uItem) =>
        uItem.productId === item.productId &&
        (uItem.variantId ?? null) === (item.variantId ?? null)
    );
    if (existing) {
      await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: existing.quantity + item.quantity },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: userCart.id,
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
        },
      });
    }
  }

  await prisma.cart.delete({ where: { id: guestCart.id } }).catch(() => {});
}
