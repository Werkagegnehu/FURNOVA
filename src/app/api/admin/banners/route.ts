import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { bannerSchema } from "@/lib/validation";
import { apiOk, handleApiError, requireAdminUser } from "@/lib/api-helpers";

export async function GET() {
  try {
    const auth = await requireAdminUser();
    if (auth.error) return auth.error;

    const banners = await prisma.promotionalBanner.findMany({
      orderBy: [{ placement: "asc" }, { sortOrder: "asc" }],
    });

    return apiOk({ banners });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAdminUser();
    if (auth.error) return auth.error;

    const body = await req.json();
    const parsed = bannerSchema.parse(body);

    const banner = await prisma.promotionalBanner.create({
      data: {
        title: parsed.title,
        subtitle: parsed.subtitle,
        badgeText: parsed.badgeText ?? null,
        ctaLabel: parsed.ctaLabel ?? null,
        ctaHref: parsed.ctaHref ?? null,
        imageUrl: parsed.imageUrl ?? null,
        placement: parsed.placement,
        isActive: parsed.isActive,
        sortOrder: parsed.sortOrder,
      },
    });

    return apiOk({ banner }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
