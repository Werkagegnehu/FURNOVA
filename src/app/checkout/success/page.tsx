"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Clock, RefreshCw } from "lucide-react";

function SuccessContent() {
  const sp = useSearchParams();
  const orderNumber = sp.get("order") || "";
  const trackingCode = sp.get("tracking") || "";
  const txRef = sp.get("tx_ref") || "";
  const provider = sp.get("provider") || "";

  const [verifying, setVerifying] = useState(false);
  const [verifyMessage, setVerifyMessage] = useState("");
  const [verifiedPaid, setVerifiedPaid] = useState(false);

  async function handleVerifyPayment() {
    if (!txRef) return;
    setVerifying(true);
    try {
      const res = await fetch("/api/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ txRef }),
      });
      const data = (await res.json()) as {
        verified?: boolean;
        message?: string;
      };
      setVerifiedPaid(Boolean(data.verified));
      setVerifyMessage(
        data.verified
          ? "Payment verified by gateway server callback."
          : data.message || "Payment is awaiting verified confirmation."
      );
    } catch {
      setVerifyMessage("Could not query verification endpoint right now.");
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <div className="border border-[#E3DCD0] bg-[#FFFFFF] p-8 text-center sm:p-12">
        <div className="mx-auto flex h-14 w-14 items-center justify-center border border-[#A77B52]/40 bg-[#EFE9DE]">
          {verifiedPaid || provider === "CASH_ON_DELIVERY" ? (
            <CheckCircle2 className="h-7 w-7 text-[#A77B52]" />
          ) : (
            <Clock className="h-7 w-7 text-[#A77B52]" />
          )}
        </div>

        <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A77B52]">
          Order Recorded
        </p>
        <h1 className="mt-2 font-editorial text-4xl font-medium text-[#242424]">
          Thank You for Choosing FURNOVA
        </h1>

        <div className="mt-6 space-y-2 border border-[#E3DCD0] bg-[#F8F6F1] p-5 text-left text-sm">
          {orderNumber && (
            <p className="flex justify-between">
              <span className="text-[#77736E]">Order Number:</span>
              <strong className="font-semibold text-[#242424]">
                {orderNumber}
              </strong>
            </p>
          )}
          {trackingCode && (
            <p className="flex justify-between">
              <span className="text-[#77736E]">Tracking Code:</span>
              <strong className="font-semibold text-[#A77B52]">
                {trackingCode}
              </strong>
            </p>
          )}
          {txRef && (
            <p className="flex justify-between">
              <span className="text-[#77736E]">Payment Reference:</span>
              <span className="font-mono text-xs text-[#242424]">{txRef}</span>
            </p>
          )}
        </div>

        <p className="mt-5 text-sm leading-relaxed text-[#77736E]">
          {provider === "CASH_ON_DELIVERY"
            ? "Your order is confirmed for white-glove dispatch. Payment will be settled upon doorstep furniture inspection."
            : provider === "BANK_TRANSFER"
              ? "Transfer to Commercial Bank of Ethiopia (1000482910452 — FURNOVA Atelier PLC) quoting your Order Number. Status moves to Confirmed once our treasury verifies deposit."
              : "Online payments are finalized strictly upon verified gateway callback confirmation (never simulated). Use the button below after completing gateway checkout."}
        </p>

        {verifyMessage && (
          <div className="mt-4 border border-[#E3DCD0] bg-[#EFE9DE] px-4 py-3 text-xs text-[#242424]">
            {verifyMessage}
          </div>
        )}

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          {txRef && provider !== "CASH_ON_DELIVERY" && (
            <button
              type="button"
              disabled={verifying}
              onClick={handleVerifyPayment}
              className="inline-flex items-center gap-2 border border-[#242424] px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#242424] hover:bg-[#EFE9DE] disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {verifying ? "Checking..." : "Check Payment Verification"}
            </button>
          )}
          <Link
            href={
              trackingCode
                ? `/track-order?ref=${encodeURIComponent(trackingCode)}`
                : "/track-order"
            }
            className="bg-[#242424] px-6 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-white hover:bg-[#A77B52]"
          >
            Track Order Status
          </Link>
          <Link
            href="/shop"
            className="border border-[#E3DCD0] px-6 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-[#242424] hover:border-[#242424]"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={<div className="p-16 text-center text-sm">Loading confirmation...</div>}>
      <SuccessContent />
    </Suspense>
  );
}
