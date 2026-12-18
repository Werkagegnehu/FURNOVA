import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { bannerSchema } from "@/lib/validation";
import { apiOk, handleApiError, requireAdminUser } from "@/lib/api-helpers";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdminUser();
    if (auth.error) return auth.error;
    const { id } = await context.params;

    const body = await req.json();
    const parsed = bannerSchema.partial().parse(body);

    const banner = await prisma.promotionalBanner.update({
      where: { id },
      data: {
        ...(parsed.title ? { title: parsed.title } : {}),
        ...(parsed.subtitle ? { subtitle: parsed.subtitle } : {}),
        ...(parsed.badgeText !== undefined ? { badgeText: parsed.badgeText } : {}),
        ...(parsed.ctaLabel !== undefined ? { ctaLabel: parsed.ctaLabel } : {}),
        ...(parsed.ctaHref !== undefined ? { ctaHref: parsed.ctaHref } : {}),
        ...(parsed.imageUrl !== undefined ? { imageUrl: parsed.imageUrl } : {}),
        ...(parsed.placement ? { placement: parsed.placement } : {}),
        ...(parsed.isActive !== undefined ? { isActive: parsed.isActive } : {}),
        ...(parsed.sortOrder !== undefined ? { sortOrder: parsed.sortOrder } : {}),
      },
    });

    return apiOk({ banner });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdminUser();
    if (auth.error) return auth.error;
    const { id } = await context.params;

    await prisma.promotionalBanner.delete({ where: { id } });
    return apiOk({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
