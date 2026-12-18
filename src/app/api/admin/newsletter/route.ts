import { prisma } from "@/lib/prisma";
import { apiOk, handleApiError, requireAdminUser } from "@/lib/api-helpers";

export async function GET() {
  try {
    const auth = await requireAdminUser();
    if (auth.error) return auth.error;

    const [subscribers, inquiries] = await Promise.all([
      prisma.newsletterSubscriber.findMany({
        orderBy: { createdAt: "desc" },
      }),
      prisma.contactInquiry.findMany({
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return apiOk({ subscribers, inquiries });
  } catch (error) {
    return handleApiError(error);
  }
}
