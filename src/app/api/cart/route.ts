import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, getOrCreateGuestToken } from "@/lib/auth";
import { parseCurrency } from "@/lib/currency";
import { getCartSummary } from "@/lib/orders";
import { cartAddSchema, cartUpdateSchema } from "@/lib/validation";
import type { DeliveryOptionKey } from "@/lib/ethiopia";
import { apiError, apiOk, handleApiError } from "@/lib/api-helpers";

async function resolveOrCreateCart(currency: "ETB" | "USD") {
  const user = await getCurrentUser();
  if (user) {
    const cart = await prisma.cart.upsert({
      where: { userId: user.id },
      create: { userId: user.id, currency },
      update: {},
    });
    return { cart, userId: user.id, guestToken: null };
  }

  const guestToken = await getOrCreateGuestToken(true);
  if (!guestToken) {
    throw new Error("Unable to initialize guest cart session.");
  }
  const cart = await prisma.cart.upsert({
    where: { guestToken },
    create: { guestToken, currency },
    update: {},
  });
  return { cart, userId: null, guestToken };
}

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const guestToken = user ? null : await getOrCreateGuestToken(false);
    const currency = parseCurrency(req.nextUrl.searchParams.get("currency"));
    const deliveryOption = (req.nextUrl.searchParams.get("deliveryOption") ||
      "ADDIS_WHITE_GLOVE") as DeliveryOptionKey;

    const summary = await getCartSummary(
      { userId: user?.id, guestToken },
      currency,
      deliveryOption
    );

    return apiOk({ cart: summary });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = cartAddSchema.parse(body);
    const currency = parseCurrency(body?.currency);

    const product = await prisma.product.findFirst({
      where: { id: parsed.productId, isActive: true },
      include: { variants: true },
    });
    if (!product) {
      return apiError("Selected furniture piece is no longer available.", 404);
    }

    const chosenVariant = parsed.variantId
      ? product.variants.find((v) => v.id === parsed.variantId)
      : product.variants.find((v) => v.isDefault) ?? product.variants[0] ?? null;

    if (parsed.variantId && !chosenVariant) {
      return apiError("Selected finish/variant was not found.", 404);
    }

    const availableStock = chosenVariant
      ? chosenVariant.stockQuantity
      : product.stockQuantity;
    if (availableStock <= 0) {
      return apiError("This configuration is currently out of stock.", 400);
    }

    const { cart, userId, guestToken } = await resolveOrCreateCart(currency);

    const existingItems = await prisma.cartItem.findMany({
      where: {
        cartId: cart.id,
        productId: product.id,
        variantId: chosenVariant?.id ?? null,
      },
    });
    const existing = existingItems[0] ?? null;

    const targetQuantity = (existing?.quantity ?? 0) + parsed.quantity;
    if (targetQuantity > availableStock) {
      return apiError(
        `Only ${availableStock} unit(s) available in stock for this selection.`,
        400
      );
    }

    if (existing) {
      await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: targetQuantity },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId: product.id,
          variantId: chosenVariant?.id ?? null,
          quantity: targetQuantity,
        },
      });
    }

    const summary = await getCartSummary({ userId, guestToken }, currency);
    return apiOk({ cart: summary });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = cartUpdateSchema.parse(body);
    const currency = parseCurrency(body?.currency);

    const user = await getCurrentUser();
    const guestToken = user ? null : await getOrCreateGuestToken(false);

    const item = await prisma.cartItem.findUnique({
      where: { id: parsed.itemId },
      include: {
        cart: true,
        product: true,
        variant: true,
      },
    });

    if (!item) {
      return apiError("Cart item not found.", 404);
    }

    const ownsCart = user
      ? item.cart.userId === user.id
      : Boolean(guestToken && item.cart.guestToken === guestToken);

    if (!ownsCart) {
      return apiError("Not authorized to update this cart item.", 403);
    }

    if (parsed.quantity <= 0) {
      await prisma.cartItem.delete({ where: { id: item.id } });
    } else {
      const available = item.variant
        ? item.variant.stockQuantity
        : item.product.stockQuantity;
      if (parsed.quantity > available) {
        return apiError(`Only ${available} unit(s) available in stock.`, 400);
      }
      await prisma.cartItem.update({
        where: { id: item.id },
        data: { quantity: parsed.quantity },
      });
    }

    const summary = await getCartSummary(
      { userId: user?.id, guestToken },
      currency
    );
    return apiOk({ cart: summary });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const guestToken = user ? null : await getOrCreateGuestToken(false);
    const currency = parseCurrency(req.nextUrl.searchParams.get("currency"));
    const itemId = req.nextUrl.searchParams.get("itemId");

    const cart = await prisma.cart.findFirst({
      where: user
        ? { userId: user.id }
        : guestToken
          ? { guestToken }
          : { id: "__none__" },
    });

    if (cart) {
      if (itemId) {
        await prisma.cartItem.deleteMany({
          where: { id: itemId, cartId: cart.id },
        });
      } else {
        await prisma.cartItem.deleteMany({
          where: { cartId: cart.id },
        });
        await prisma.cart.update({
          where: { id: cart.id },
          data: { couponCode: null },
        });
      }
    }

    const summary = await getCartSummary(
      { userId: user?.id, guestToken },
      currency
    );
    return apiOk({ cart: summary });
  } catch (error) {
    return handleApiError(error);
  }
}
