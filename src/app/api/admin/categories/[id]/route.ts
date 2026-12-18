import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";
import {
  apiError,
  apiOk,
  handleApiError,
  requireAdminUser,
} from "@/lib/api-helpers";

const categoryUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  slug: z.string().trim().max(90).optional(),
  description: z.string().trim().max(320).nullable().optional(),
  imageUrl: z.string().trim().min(1).optional(),
  sortOrder: z.number().int().min(0).optional(),
  isFeatured: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdminUser();
    if (auth.error) return auth.error;
    const { id } = await context.params;

    const body = await req.json();
    const parsed = categoryUpdateSchema.parse(body);

    const category = await prisma.category.update({
      where: { id },
      data: {
        ...(parsed.name ? { name: parsed.name } : {}),
        ...(parsed.slug ? { slug: slugify(parsed.slug) } : {}),
        ...(parsed.description !== undefined
          ? { description: parsed.description }
          : {}),
        ...(parsed.imageUrl ? { imageUrl: parsed.imageUrl } : {}),
        ...(parsed.sortOrder !== undefined ? { sortOrder: parsed.sortOrder } : {}),
        ...(parsed.isFeatured !== undefined
          ? { isFeatured: parsed.isFeatured }
          : {}),
      },
    });

    return apiOk({ category });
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

    const productCount = await prisma.product.count({
      where: { categoryId: id },
    });
    if (productCount > 0) {
      return apiError(
        "Reassign or delete products in this category before deleting it.",
        400
      );
    }

    await prisma.category.delete({ where: { id } });
    return apiOk({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
