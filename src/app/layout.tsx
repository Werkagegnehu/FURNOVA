import type { Metadata } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/components/providers/StoreProvider";
import { StorefrontChrome } from "@/components/layout/StorefrontChrome";
import { getStoreConfig } from "@/lib/store-settings";
import { prisma } from "@/lib/prisma";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--font-cormorant",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "FURNOVA — Architectural Furniture & Quiet Luxury Living",
    template: "%s | FURNOVA",
  },
  description:
    "Discover sculptural Scandinavian-inspired solid oak, walnut, travertine, and bouclé furniture crafted for modern homes in Addis Ababa and worldwide.",
  keywords: [
    "FURNOVA",
    "luxury furniture Ethiopia",
    "Addis Ababa furniture",
    "Scandinavian furniture",
    "solid oak dining table",
    "bouclé sofa",
    "modern interior design",
  ],
  openGraph: {
    title: "FURNOVA — Create a Home That Feels Like You",
    description:
      "Heirloom-grade architectural furniture with white-glove delivery across Addis Ababa, regional Ethiopia, and international freight.",
    type: "website",
    locale: "en_US",
    siteName: "FURNOVA",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const storeConfig = await getStoreConfig();
  let announcementText = storeConfig.announcementText;

  if (process.env.DATABASE_URL) {
    try {
      const activeAnnouncement = await prisma.promotionalBanner.findFirst({
        where: { placement: "ANNOUNCEMENT", isActive: true },
        orderBy: { sortOrder: "asc" },
      });
      if (activeAnnouncement) {
        announcementText = `${activeAnnouncement.title} — ${activeAnnouncement.subtitle}`;
      }
    } catch {
      // Fallback to default store config before initial migration
    }
  }

  return (
    <html lang="en" className={`${manrope.variable} ${cormorant.variable}`}>
      <body className="min-h-screen bg-[#F8F6F1] text-[#242424] antialiased selection:bg-[#A77B52]/20 selection:text-[#242424]">
        <StoreProvider>
          <StorefrontChrome
            announcementText={announcementText}
            storeConfig={storeConfig}
          >
            {children}
          </StorefrontChrome>
        </StoreProvider>
      </body>
    </html>
  );
}
