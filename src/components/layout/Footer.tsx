"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, MapPin, Phone, Mail } from "lucide-react";
import type { StoreConfigValue } from "@/lib/store-settings";
import { useStore } from "@/components/providers/StoreProvider";

export function Footer({ storeConfig }: { storeConfig: StoreConfigValue }) {
  const { showToast } = useStore();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source: "footer" }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        showToast(data.error || "Unable to subscribe.", "error");
        return;
      }
      setEmail("");
      showToast(data.message || "Subscribed to FURNOVA Journal.", "success");
    } catch {
      showToast("Network error while subscribing.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <footer className="border-t border-[#E3DCD0] bg-[#242424] text-[#EFE9DE]">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <Link
              href="/"
              className="font-editorial text-3xl font-semibold tracking-[0.22em] text-[#FFFFFF]"
            >
              FURNOVA
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#EFE9DE]/75">
              {storeConfig.tagline}. Crafted in limited architectural editions using
              kiln-dried European oak, natural travertine, and tactile bouclé for
              residences across Ethiopia and worldwide.
            </p>
            <div className="mt-6 space-y-2.5 text-xs text-[#EFE9DE]/70">
              <p className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A77B52]" />
                <span>{storeConfig.addisShowroomAddress}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="h-3.5 w-3.5 shrink-0 text-[#A77B52]" />
                <span>{storeConfig.supportPhone}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="h-3.5 w-3.5 shrink-0 text-[#A77B52]" />
                <span>{storeConfig.supportEmail}</span>
              </p>
            </div>
          </div>

          {/* Shop Links */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#FFFFFF]">
              Curated Rooms
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#EFE9DE]/75">
              <li>
                <Link href="/shop" className="transition-colors hover:text-[#A77B52]">
                  All Furniture
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?room=living-room"
                  className="transition-colors hover:text-[#A77B52]"
                >
                  Living Room
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?room=bedroom"
                  className="transition-colors hover:text-[#A77B52]"
                >
                  Bedroom Sanctuary
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?room=dining"
                  className="transition-colors hover:text-[#A77B52]"
                >
                  Dining &amp; Gathering
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?room=office"
                  className="transition-colors hover:text-[#A77B52]"
                >
                  Quiet Study &amp; Office
                </Link>
              </li>
              <li>
                <Link
                  href="/collections"
                  className="transition-colors hover:text-[#A77B52]"
                >
                  Seasonal Collections
                </Link>
              </li>
            </ul>
          </div>

          {/* Client Concierge */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#FFFFFF]">
              Client Services
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#EFE9DE]/75">
              <li>
                <Link
                  href="/track-order"
                  className="transition-colors hover:text-[#A77B52]"
                >
                  Order Tracking
                </Link>
              </li>
              <li>
                <Link
                  href="/account"
                  className="transition-colors hover:text-[#A77B52]"
                >
                  My Account
                </Link>
              </li>
              <li>
                <Link href="/cart" className="transition-colors hover:text-[#A77B52]">
                  Shopping Bag
                </Link>
              </li>
              <li>
                <Link href="/about" className="transition-colors hover:text-[#A77B52]">
                  Craftsmanship &amp; Story
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="transition-colors hover:text-[#A77B52]"
                >
                  Private Consultations
                </Link>
              </li>
            </ul>
          </div>

          {/* Newsletter */}
          <div className="lg:col-span-4">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#FFFFFF]">
              The Atelier Journal
            </h3>
            <p className="mt-4 text-sm leading-relaxed text-[#EFE9DE]/75">
              Receive seasonal collection previews, architectural lookbooks, and
              private Bole showroom invitations.
            </p>
            <form onSubmit={handleSubscribe} className="mt-5">
              <div className="flex border border-[#EFE9DE]/25 bg-[#FFFFFF]/5 focus-within:border-[#A77B52]">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  aria-label="Newsletter email address"
                  className="w-full bg-transparent px-4 py-3 text-sm text-[#FFFFFF] placeholder:text-[#EFE9DE]/45 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  aria-label="Subscribe to newsletter"
                  className="flex shrink-0 items-center gap-1.5 bg-[#A77B52] px-4 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-[#8A623D] disabled:opacity-60"
                >
                  {submitting ? "..." : "Join"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>
            <p className="mt-4 text-[11px] text-[#EFE9DE]/55">
              Showroom Hours: {storeConfig.showroomHours}
            </p>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-[#EFE9DE]/15 pt-8 text-xs text-[#EFE9DE]/60 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} FURNOVA Atelier PLC. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-3 text-[11px] uppercase tracking-[0.14em]">
            <span>Chapa</span>
            <span>·</span>
            <span>Telebirr</span>
            <span>·</span>
            <span>International Cards</span>
            <span>·</span>
            <span>White-Glove Ethiopia</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
