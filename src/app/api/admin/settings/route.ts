import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { DEFAULT_STORE_CONFIG, getStoreConfig } from "@/lib/store-settings";
import { getPaymentProviderStatus } from "@/lib/payments";
import { isCloudinaryConfigured } from "@/lib/media";
import { apiOk, handleApiError, requireAdminUser } from "@/lib/api-helpers";

const settingsSchema = z.object({
  brandName: z.string().trim().min(2).max(80),
  tagline: z.string().trim().min(2).max(160),
  announcementText: z.string().trim().min(4).max(260),
  etbPerUsd: z.number().positive(),
  addisShowroomAddress: z.string().trim().min(4).max(240),
  supportEmail: z.string().trim().email(),
  supportPhone: z.string().trim().min(6).max(40),
  freeAddisDeliveryThresholdETB: z.number().nonnegative(),
  showroomHours: z.string().trim().min(4).max(160),
});

export async function GET() {
  try {
    const auth = await requireAdminUser();
    if (auth.error) return auth.error;

    const settings = await getStoreConfig();
    return apiOk({
      settings,
      integrations: {
        cloudinaryConfigured: isCloudinaryConfigured(),
        payments: getPaymentProviderStatus(),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const auth = await requireAdminUser();
    if (auth.error) return auth.error;

    const body = await req.json();
    const parsed = settingsSchema.parse(body);

    const nextValue = {
      ...DEFAULT_STORE_CONFIG,
      ...parsed,
    };

    await prisma.storeSetting.upsert({
      where: { key: "general" },
      create: { key: "general", value: nextValue },
      update: { value: nextValue },
    });

    return apiOk({ settings: nextValue });
  } catch (error) {
    return handleApiError(error);
  }
}
