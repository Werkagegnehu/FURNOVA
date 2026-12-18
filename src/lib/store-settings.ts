import { prisma } from "./prisma";

export interface StoreConfigValue {
  brandName: string;
  tagline: string;
  announcementText: string;
  etbPerUsd: number;
  addisShowroomAddress: string;
  supportEmail: string;
  supportPhone: string;
  freeAddisDeliveryThresholdETB: number;
  showroomHours: string;
}

export const DEFAULT_STORE_CONFIG: StoreConfigValue = {
  brandName: "FURNOVA",
  tagline: "Architectural Furniture & Quiet Luxury Living",
  announcementText:
    "Complimentary white-glove delivery across Addis Ababa on orders over ETB 75,000 · Seasonal Nordic Oak Atelier Edit now open",
  etbPerUsd: 128,
  addisShowroomAddress: "Bole Atlas Diplomatic Quarter, Cape Verde St, Addis Ababa, Ethiopia",
  supportEmail: "concierge@furnova.com",
  supportPhone: "+251 11 667 4820",
  freeAddisDeliveryThresholdETB: 75000,
  showroomHours: "Mon – Sat: 9:00 AM – 7:00 PM · Sun: 11:00 AM – 5:00 PM",
};

export async function getStoreConfig(): Promise<StoreConfigValue> {
  if (!process.env.DATABASE_URL) {
    return DEFAULT_STORE_CONFIG;
  }
  try {
    const row = await prisma.storeSetting.findUnique({
      where: { key: "general" },
    });
    if (!row || typeof row.value !== "object" || row.value === null) {
      return DEFAULT_STORE_CONFIG;
    }
    return {
      ...DEFAULT_STORE_CONFIG,
      ...(row.value as Partial<StoreConfigValue>),
    };
  } catch {
    return DEFAULT_STORE_CONFIG;
  }
}
