import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/utils";
import { apiOk, handleApiError, requireAdminUser } from "@/lib/api-helpers";

export async function GET() {
  try {
    const auth = await requireAdminUser();
    if (auth.error) return auth.error;

    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        preferredCurrency: true,
        createdAt: true,
        orders: {
          select: {
            id: true,
            orderNumber: true,
            totalAmount: true,
            currency: true,
            status: true,
            createdAt: true,
          },
        },
      },
    });

    return apiOk({
      customers: users.map((u) => {
        const totalSpentETB = u.orders.reduce((sum, o) => {
          const val = toNumber(o.totalAmount);
          return sum + (o.currency === "USD" ? val * 128 : val);
        }, 0);
        return {
          id: u.id,
          name: u.name,
          email: u.email,
          phone: u.phone,
          role: u.role,
          isActive: u.isActive,
          preferredCurrency: u.preferredCurrency,
          orderCount: u.orders.length,
          totalSpentETB: Math.round(totalSpentETB),
          createdAt: u.createdAt.toISOString(),
          orders: u.orders.map((o) => ({
            ...o,
            totalAmount: toNumber(o.totalAmount),
            createdAt: o.createdAt.toISOString(),
          })),
        };
      }),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
