import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/utils";
import { apiOk, handleApiError, requireAdminUser } from "@/lib/api-helpers";

export async function GET() {
  try {
    const auth = await requireAdminUser();
    if (auth.error) return auth.error;

    const [
      orders,
      customerCount,
      productCount,
      lowStockProducts,
      topOrderItems,
      recentOrders,
    ] = await Promise.all([
      prisma.order.findMany({
        where: { status: { not: "CANCELLED" } },
        select: {
          totalAmount: true,
          currency: true,
          paymentStatus: true,
          createdAt: true,
        },
      }),
      prisma.user.count({ where: { role: "CUSTOMER" } }),
      prisma.product.count(),
      prisma.product.findMany({
        where: {
          isActive: true,
          stockQuantity: { lte: 5 },
        },
        orderBy: { stockQuantity: "asc" },
        take: 10,
        select: {
          id: true,
          name: true,
          slug: true,
          sku: true,
          stockQuantity: true,
          lowStockThreshold: true,
        },
      }),
      prisma.orderItem.groupBy({
        by: ["productId", "productName"],
        _sum: { quantity: true, lineTotal: true },
        orderBy: { _sum: { quantity: "desc" } },
        take: 5,
      }),
      prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        take: 8,
        include: {
          items: { select: { quantity: true } },
        },
      }),
    ]);

    let revenueETB = 0;
    const monthlySeriesMap = new Map<string, number>();

    for (const order of orders) {
      const amount = toNumber(order.totalAmount);
      const amountInETB = order.currency === "USD" ? amount * 128 : amount;
      revenueETB += amountInETB;

      const key = order.createdAt.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      monthlySeriesMap.set(key, (monthlySeriesMap.get(key) ?? 0) + amountInETB);
    }

    const salesSeries = Array.from(monthlySeriesMap.entries())
      .slice(-10)
      .map(([label, revenue]) => ({ label, revenue: Math.round(revenue) }));

    return apiOk({
      metrics: {
        totalRevenueETB: Math.round(revenueETB),
        totalOrders: orders.length,
        totalCustomers: customerCount,
        totalProducts: productCount,
        lowStockCount: lowStockProducts.length,
      },
      salesSeries,
      popularProducts: topOrderItems.map((item) => ({
        productId: item.productId,
        productName: item.productName,
        unitsSold: item._sum.quantity ?? 0,
        revenue: toNumber(item._sum.lineTotal),
      })),
      lowStockAlerts: lowStockProducts,
      recentOrders: recentOrders.map((order) => ({
        id: order.id,
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        customerEmail: order.customerEmail,
        status: order.status,
        paymentStatus: order.paymentStatus,
        currency: order.currency,
        totalAmount: toNumber(order.totalAmount),
        itemCount: order.items.reduce((acc, i) => acc + i.quantity, 0),
        createdAt: order.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
