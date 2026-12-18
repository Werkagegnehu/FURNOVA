"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Heart,
  Menu,
  Search,
  ShoppingBag,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/shop" },
  { label: "Living Room", href: "/shop?room=living-room" },
  { label: "Bedroom", href: "/shop?room=bedroom" },
  { label: "Dining", href: "/shop?room=dining" },
  { label: "Office", href: "/shop?room=office" },
  { label: "Collections", href: "/collections" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export function Navbar({ announcementText }: { announcementText: string }) {
  const pathname = usePathname();
  const {
    user,
    currency,
    setCurrency,
    cart,
    wishlistIds,
    setIsCartOpen,
    setIsSearchOpen,
  } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="sticky top-0 z-50 w-full">
      {/* A. Announcement Bar */}
      <div className="border-b border-[#E3DCD0]/60 bg-[#242424] px-4 py-2 text-xs text-[#F8F6F1]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <p className="truncate tracking-wide text-[#EFE9DE]">
            {announcementText}
          </p>
          <div className="flex shrink-0 items-center gap-3">
            <Link
              href="/track-order"
              className="hidden text-[11px] uppercase tracking-[0.16em] text-[#EFE9DE]/80 transition-colors hover:text-[#FFFFFF] sm:inline"
            >
              Track Order
            </Link>
            <div
              role="group"
              aria-label="Currency selector"
              className="flex items-center border border-[#EFE9DE]/25 text-[11px]"
            >
              <button
                type="button"
                onClick={() => setCurrency("ETB")}
                className={`px-2 py-0.5 font-medium tracking-wider transition-colors ${
                  currency === "ETB"
                    ? "bg-[#A77B52] text-[#FFFFFF]"
                    : "text-[#EFE9DE]/80 hover:text-[#FFFFFF]"
                }`}
              >
                ETB
              </button>
              <button
                type="button"
                onClick={() => setCurrency("USD")}
                className={`px-2 py-0.5 font-medium tracking-wider transition-colors ${
                  currency === "USD"
                    ? "bg-[#A77B52] text-[#FFFFFF]"
                    : "text-[#EFE9DE]/80 hover:text-[#FFFFFF]"
                }`}
              >
                USD
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* B. Main Navigation */}
      <div
        className={`border-b border-[#E3DCD0] transition-colors duration-300 ${
          scrolled
            ? "bg-[#F8F6F1]/95 shadow-[0_4px_24px_rgba(36,36,36,0.05)] backdrop-blur-md"
            : "bg-[#F8F6F1]"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-20 lg:px-8">
          <div className="flex items-center gap-3 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="p-2 text-[#242424] transition-colors hover:text-[#A77B52]"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>

          {/* Brand Logo */}
          <Link
            href="/"
            className="font-editorial text-2xl font-semibold tracking-[0.22em] text-[#242424] transition-colors hover:text-[#A77B52] sm:text-[26px]"
          >
            FURNOVA
          </Link>

          {/* Desktop Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-5 xl:gap-6 lg:flex"
          >
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href.split("?")[0]);
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`whitespace-nowrap text-[12px] font-medium uppercase tracking-[0.14em] transition-colors ${
                    active
                      ? "text-[#A77B52]"
                      : "text-[#242424]/85 hover:text-[#A77B52]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Utility Icons */}
          <div className="flex items-center gap-1 sm:gap-2.5">
            {user?.role === "ADMIN" && (
              <Link
                href="/admin"
                className="hidden items-center gap-1.5 border border-[#A77B52]/40 bg-[#EFE9DE] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#242424] transition-colors hover:bg-[#A77B52] hover:text-white md:inline-flex"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin
              </Link>
            )}

            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              aria-label="Search furniture"
              className="p-2 text-[#242424] transition-colors hover:text-[#A77B52]"
            >
              <Search className="h-[18px] w-[18px]" />
            </button>

            <Link
              href={user ? "/account" : "/login"}
              aria-label={user ? "My account" : "Sign in"}
              className="p-2 text-[#242424] transition-colors hover:text-[#A77B52]"
            >
              <User className="h-[18px] w-[18px]" />
            </Link>

            <Link
              href={user ? "/account?tab=wishlist" : "/login?next=/account"}
              aria-label="Wishlist"
              className="relative p-2 text-[#242424] transition-colors hover:text-[#A77B52]"
            >
              <Heart className="h-[18px] w-[18px]" />
              {wishlistIds.size > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#A77B52] px-1 text-[10px] font-semibold text-white">
                  {wishlistIds.size}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              aria-label="Shopping cart"
              className="relative flex items-center gap-1.5 p-2 text-[#242424] transition-colors hover:text-[#A77B52]"
            >
              <ShoppingBag className="h-[18px] w-[18px]" />
              {cart.itemCount > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#242424] px-1 text-[10px] font-semibold text-white">
                  {cart.itemCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-[70] bg-[#242424]/45 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-y-0 left-0 z-[80] flex w-full max-w-xs flex-col bg-[#F8F6F1] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#E3DCD0] px-6 py-5">
                <span className="font-editorial text-2xl font-semibold tracking-[0.2em]">
                  FURNOVA
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                  className="p-1 text-[#77736E] hover:text-[#242424]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-6">
                <nav className="flex flex-col space-y-1">
                  {NAV_LINKS.map((item) => (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="border-b border-[#E3DCD0]/60 py-3.5 text-sm font-medium uppercase tracking-[0.14em] text-[#242424] transition-colors hover:text-[#A77B52]"
                    >
                      {item.label}
                    </Link>
                  ))}
                  <Link
                    href="/track-order"
                    onClick={() => setMobileOpen(false)}
                    className="border-b border-[#E3DCD0]/60 py-3.5 text-sm font-medium uppercase tracking-[0.14em] text-[#77736E] hover:text-[#242424]"
                  >
                    Track Order
                  </Link>
                  {user?.role === "ADMIN" && (
                    <Link
                      href="/admin"
                      onClick={() => setMobileOpen(false)}
                      className="py-3.5 text-sm font-semibold uppercase tracking-[0.14em] text-[#A77B52]"
                    >
                      Admin Dashboard
                    </Link>
                  )}
                </nav>
              </div>

              <div className="border-t border-[#E3DCD0] bg-[#EFE9DE] px-6 py-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-wider text-[#77736E]">
                    Display Currency
                  </span>
                  <div className="flex border border-[#242424]/20">
                    <button
                      type="button"
                      onClick={() => setCurrency("ETB")}
                      className={`px-3 py-1 text-xs font-semibold ${
                        currency === "ETB"
                          ? "bg-[#242424] text-white"
                          : "bg-white text-[#242424]"
                      }`}
                    >
                      ETB
                    </button>
                    <button
                      type="button"
                      onClick={() => setCurrency("USD")}
                      className={`px-3 py-1 text-xs font-semibold ${
                        currency === "USD"
                          ? "bg-[#242424] text-white"
                          : "bg-white text-[#242424]"
                      }`}
                    >
                      USD
                    </button>
                  </div>
                </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
