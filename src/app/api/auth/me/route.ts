import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { apiOk } from "@/lib/api-helpers";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return apiOk({ user: null, wishlistCount: 0 });
  }

  const wishlist = await prisma.wishlist.findUnique({
    where: { userId: user.id },
    include: {
      items: {
        select: { productId: true },
      },
    },
  });

  return apiOk({
    user,
    wishlistProductIds: wishlist?.items.map((item) => item.productId) ?? [],
    wishlistCount: wishlist?.items.length ?? 0,
  });
}
