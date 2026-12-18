"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { CartDrawer } from "@/components/shop/CartDrawer";
import { SearchModal } from "@/components/shop/SearchModal";
import { QuickViewModal } from "@/components/shop/QuickViewModal";
import { CompareBar } from "@/components/shop/CompareBar";
import { ToastViewport } from "@/components/ui/ToastViewport";
import type { StoreConfigValue } from "@/lib/store-settings";

export function StorefrontChrome({
  announcementText,
  storeConfig,
  children,
}: {
  announcementText: string;
  storeConfig: StoreConfigValue;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isAdminRoute = pathname.startsWith("/admin");

  if (isAdminRoute) {
    return (
      <>
        {children}
        <ToastViewport />
      </>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar announcementText={announcementText} />
      <main className="flex-1">{children}</main>
      <Footer storeConfig={storeConfig} />
      <CartDrawer />
      <SearchModal />
      <QuickViewModal />
      <CompareBar />
      <ToastViewport />
    </div>
  );
}
