import { prisma } from "@/lib/prisma";
import { apiOk, handleApiError } from "@/lib/api-helpers";

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        _count: {
          select: { products: { where: { isActive: true } } },
        },
      },
    });

    return apiOk({
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        imageUrl: c.imageUrl,
        sortOrder: c.sortOrder,
        isFeatured: c.isFeatured,
        productCount: c._count.products,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
