import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";
import { apiOk, handleApiError, requireAdminUser } from "@/lib/api-helpers";

const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().max(90).optional(),
  description: z.string().trim().max(320).optional().or(z.literal("")),
  imageUrl: z.string().trim().min(1),
  sortOrder: z.number().int().min(0).default(0),
  isFeatured: z.boolean().default(true),
});

export async function GET() {
  try {
    const auth = await requireAdminUser();
    if (auth.error) return auth.error;

    const categories = await prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
      include: { _count: { select: { products: true } } },
    });

    return apiOk({ categories });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAdminUser();
    if (auth.error) return auth.error;

    const body = await req.json();
    const parsed = categorySchema.parse(body);

    const category = await prisma.category.create({
      data: {
        name: parsed.name,
        slug: slugify(parsed.slug || parsed.name),
        description: parsed.description || null,
        imageUrl: parsed.imageUrl,
        sortOrder: parsed.sortOrder,
        isFeatured: parsed.isFeatured,
      },
    });

    return apiOk({ category }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
