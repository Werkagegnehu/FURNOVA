"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Scale, X } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { formatPrice, resolveUnitPrice } from "@/lib/currency";

export function CompareBar() {
  const { compareList, toggleCompare, clearCompare, currency } = useStore();
  const [openModal, setOpenModal] = useState(false);

  if (compareList.length === 0) return null;

  return (
    <>
      <div className="fixed bottom-4 left-4 z-[60] flex items-center gap-3 border border-[#E3DCD0] bg-[#242424] px-4 py-2.5 text-xs text-[#F8F6F1] shadow-xl">
        <Scale className="h-4 w-4 text-[#A77B52]" />
        <span>Compare ({compareList.length}/3)</span>
        <button
          type="button"
          onClick={() => setOpenModal(true)}
          className="bg-[#A77B52] px-3 py-1 font-semibold uppercase tracking-wider text-white hover:bg-[#8A623D]"
        >
          Compare Now
        </button>
        <button
          type="button"
          onClick={clearCompare}
          aria-label="Clear comparison"
          className="text-[#EFE9DE]/70 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <AnimatePresence>
        {openModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpenModal(false)}
            className="fixed inset-0 z-[85] flex items-center justify-center bg-[#242424]/55 p-4 backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[88vh] w-full max-w-5xl overflow-auto border border-[#E3DCD0] bg-[#F8F6F1] p-6 shadow-2xl sm:p-8"
            >
              <div className="flex items-center justify-between border-b border-[#E3DCD0] pb-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.18em] text-[#A77B52]">
                    Side-by-Side Specification
                  </p>
                  <h2 className="font-editorial text-3xl text-[#242424]">
                    Compare Furniture Pieces
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setOpenModal(false)}
                  aria-label="Close comparison"
                  className="p-2 text-[#77736E] hover:text-[#242424]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-6 overflow-x-auto">
                <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E3DCD0]">
                      <th className="w-40 py-3 pr-4 text-xs uppercase tracking-wider text-[#77736E]">
                        Piece
                      </th>
                      {compareList.map((item) => (
                        <th key={item.id} className="min-w-48 px-4 py-3 align-top">
                          <div className="relative aspect-[4/3] w-full overflow-hidden border border-[#E3DCD0] bg-[#EFE9DE]">
                            <Image
                              src={item.images[0]?.url || "/images/cat-sofas.jpg"}
                              alt={item.name}
                              fill
                              sizes="220px"
                              className="object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => toggleCompare(item)}
                              aria-label={`Remove ${item.name} from compare`}
                              className="absolute right-2 top-2 bg-[#FFFFFF]/90 p-1 text-[#242424] hover:bg-[#242424] hover:text-white"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <Link
                            href={`/products/${item.slug}`}
                            onClick={() => setOpenModal(false)}
                            className="mt-3 block font-editorial text-xl font-medium text-[#242424] hover:text-[#A77B52]"
                          >
                            {item.name}
                          </Link>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3DCD0]">
                    <tr>
                      <td className="py-3 pr-4 text-xs uppercase tracking-wider text-[#77736E]">
                        Price
                      </td>
                      {compareList.map((item) => {
                        const pricing = resolveUnitPrice(item, null, currency);
                        return (
                          <td key={item.id} className="px-4 py-3 font-semibold">
                            {formatPrice(pricing.price, currency)}
                          </td>
                        );
                      })}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 text-xs uppercase tracking-wider text-[#77736E]">
                        Category
                      </td>
                      {compareList.map((item) => (
                        <td key={item.id} className="px-4 py-3">
                          {item.category.name}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 text-xs uppercase tracking-wider text-[#77736E]">
                        Dimensions
                      </td>
                      {compareList.map((item) => (
                        <td key={item.id} className="px-4 py-3">
                          {item.dimensions.summary}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 text-xs uppercase tracking-wider text-[#77736E]">
                        Materials
                      </td>
                      {compareList.map((item) => (
                        <td key={item.id} className="px-4 py-3">
                          {item.materials.join(", ")}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 text-xs uppercase tracking-wider text-[#77736E]">
                        Lead Time
                      </td>
                      {compareList.map((item) => (
                        <td key={item.id} className="px-4 py-3">
                          {item.leadTimeDays} business days
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 text-xs uppercase tracking-wider text-[#77736E]">
                        Rating
                      </td>
                      {compareList.map((item) => (
                        <td key={item.id} className="px-4 py-3">
                          {item.ratingAverage.toFixed(1)} / 5 ({item.reviewCount})
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
