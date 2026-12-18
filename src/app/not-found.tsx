import React from "react";
import Link from "next/link";

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A77B52]">
        404 · Not Found
      </p>
      <h1 className="mt-2 font-editorial text-4xl text-[#242424]">
        This Page Could Not Be Located
      </h1>
      <p className="mt-3 text-sm text-[#77736E]">
        The furniture piece or collection you requested may have been archived or
        moved.
      </p>
      <div className="mt-7 flex justify-center gap-3">
        <Link
          href="/shop"
          className="bg-[#242424] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-[#A77B52]"
        >
          Explore Collection
        </Link>
        <Link
          href="/"
          className="border border-[#E3DCD0] bg-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#242424]"
        >
          Homepage
        </Link>
      </div>
    </div>
  );
}
