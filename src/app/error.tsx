"use client";

import React from "react";
import Link from "next/link";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A77B52]">
        FURNOVA Concierge Notice
      </p>
      <h1 className="mt-2 font-editorial text-4xl text-[#242424]">
        Something Interrupted This View
      </h1>
      <p className="mt-3 text-sm text-[#77736E]">
        An unexpected interruption occurred while loading this page. Please try
        again or verify your database connection if running locally.
      </p>
      <div className="mt-7 flex justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="bg-[#242424] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-[#A77B52]"
        >
          Try Again
        </button>
        <Link
          href="/"
          className="border border-[#E3DCD0] bg-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#242424]"
        >
          Return Home
        </Link>
      </div>
    </div>
  );
}
