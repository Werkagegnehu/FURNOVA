import React from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Our Atelier & Craft",
  description:
    "Discover FURNOVA's design philosophy uniting Scandinavian minimalism, precision joinery, and Ethiopia's modern architectural craft.",
};

export default function AboutPage() {
  return (
    <div>
      <section className="border-b border-[#E3DCD0] bg-[#EFE9DE]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24">
          <div className="lg:col-span-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#A77B52]">
              The FURNOVA Atelier
            </p>
            <h1 className="mt-3 font-editorial text-4xl font-medium leading-tight text-[#242424] sm:text-5xl">
              Architecture You Can Touch, Built for Generations.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-[#77736E]">
              Founded in Addis Ababa with Scandinavian design discipline, FURNOVA
              crafts residential and hospitality furniture that elevates daily
              rituals. We work exclusively with kiln-dried FSC European oak,
              American walnut, honed travertine, and high-resilience Belgian
              textiles.
            </p>
          </div>
          <div className="relative aspect-[16/10] w-full overflow-hidden border border-[#E3DCD0] lg:col-span-6">
            <Image
              src="/images/promo-atelier.jpg"
              alt="FURNOVA Atelier craftsmanship"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div className="border border-[#E3DCD0] bg-[#FFFFFF] p-7">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A77B52]">
              01 · Provenance
            </p>
            <h2 className="mt-2 font-editorial text-2xl text-[#242424]">
              Honest Natural Materials
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#77736E]">
              Zero particleboard shortcuts. Our frames rely on solid mortise-and-tenon
              joinery finished with zero-VOC plant oils that deepen in character
              each year.
            </p>
          </div>

          <div className="border border-[#E3DCD0] bg-[#FFFFFF] p-7">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A77B52]">
              02 · Addis &amp; Global
            </p>
            <h2 className="mt-2 font-editorial text-2xl text-[#242424]">
              Seamless Delivery Infrastructure
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#77736E]">
              From white-glove room installation across Addis Ababa to crated
              regional freight across Ethiopia and international export, every piece
              arrives protected.
            </p>
          </div>

          <div className="border border-[#E3DCD0] bg-[#FFFFFF] p-7">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A77B52]">
              03 · Showroom
            </p>
            <h2 className="mt-2 font-editorial text-2xl text-[#242424]">
              Bole Atlas Flagship Gallery
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#77736E]">
              Experience fabric swatches, timber samples, and bespoke room planning
              in person at our Cape Verde Street gallery in Addis Ababa.
            </p>
          </div>
        </div>

        <div className="mt-12 text-center">
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 bg-[#242424] px-8 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-white hover:bg-[#A77B52]"
          >
            Explore the Collection
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
