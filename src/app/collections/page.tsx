import React from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Curated Collections",
  description:
    "Explore FURNOVA seasonal and architectural furniture capsules: Nordic Autumn, Addis Atelier, Sculptural Stone & Oak, and Quiet Study.",
};

const COLLECTIONS = [
  {
    name: "Nordic Autumn",
    tag: "Nordic Autumn",
    tagline: "Soft bouclé curves meet warm European oak.",
    description:
      "Inspired by crisp morning light and serene Nordic interiors, Nordic Autumn brings together tactile Belgian wool, low-slung seating profiles, and hand-rubbed matte oak finishes.",
    image: "/images/prod-sofa-oslo.jpg",
    href: "/shop?collection=Nordic+Autumn",
  },
  {
    name: "Addis Atelier",
    tag: "Addis Atelier",
    tagline: "Architectural scale crafted for generous modern living.",
    description:
      "Designed in our Bole design studio for contemporary Ethiopian residences and diplomatic interiors—featuring deep modular sectionals, solid timber joinery, and effortless durability.",
    image: "/images/prod-sofa-addis.jpg",
    href: "/shop?collection=Addis+Atelier",
  },
  {
    name: "Sculptural Stone",
    tag: "Sculptural Stone",
    tagline: "Honed travertine & brushed brass warmth.",
    description:
      "Luminous alabaster domes, travertine lamp monoliths, and chamfered dining surfaces celebrating natural mineral grain and soft architectural glow.",
    image: "/images/prod-lamp-solis.jpg",
    href: "/shop?collection=Sculptural+Stone",
  },
  {
    name: "Quiet Study",
    tag: "Quiet Study",
    tagline: "Focused materiality for creative work.",
    description:
      "Tailored wool ergonomics, solid oak armrests, and fluted storage cabinets that keep home offices calm, acoustic, and uncluttered.",
    image: "/images/prod-office-chair.jpg",
    href: "/shop?room=office",
  },
];

export default function CollectionsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="max-w-2xl border-b border-[#E3DCD0] pb-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#A77B52]">
          Editorial Capsules
        </p>
        <h1 className="mt-2 font-editorial text-4xl font-medium text-[#242424] sm:text-5xl">
          FURNOVA Collections
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#77736E]">
          Each collection pairs natural hardwood provenance with enduring
          architectural proportions, tailored to evolve gracefully with your home.
        </p>
      </div>

      <div className="mt-12 space-y-12">
        {COLLECTIONS.map((col, idx) => (
          <article
            key={col.name}
            className="grid grid-cols-1 items-center border border-[#E3DCD0] bg-[#FFFFFF] lg:grid-cols-12"
          >
            <div
              className={`relative aspect-[16/11] w-full overflow-hidden bg-[#EFE9DE] lg:col-span-6 lg:aspect-[5/4] ${
                idx % 2 === 1 ? "lg:order-2" : ""
              }`}
            >
              <Image
                src={col.image}
                alt={col.name}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>

            <div className="p-8 sm:p-12 lg:col-span-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A77B52]">
                Capsule 0{idx + 1}
              </p>
              <h2 className="mt-2 font-editorial text-3xl font-medium text-[#242424] sm:text-4xl">
                {col.name}
              </h2>
              <p className="mt-2 font-editorial text-xl italic text-[#77736E]">
                {col.tagline}
              </p>
              <p className="mt-4 text-sm leading-relaxed text-[#77736E]">
                {col.description}
              </p>
              <Link
                href={col.href}
                className="mt-7 inline-flex items-center gap-2 bg-[#242424] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:bg-[#A77B52]"
              >
                Explore {col.name}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
