"use client";

import React, { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [devResetUrl, setDevResetUrl] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    setDevResetUrl("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as {
        message?: string;
        devResetUrl?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Unable to process request.");
        return;
      }
      setMessage(
        data.message ||
          "If an account exists for that email, password reset instructions have been issued."
      );
      if (data.devResetUrl) {
        setDevResetUrl(data.devResetUrl);
      }
    } catch {
      setError("Network error. Please retry.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="border border-[#E3DCD0] bg-[#FFFFFF] p-8 sm:p-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A77B52]">
          Account Recovery
        </p>
        <h1 className="mt-2 font-editorial text-4xl font-medium text-[#242424]">
          Reset Password
        </h1>
        <p className="mt-2 text-sm text-[#77736E]">
          Enter your email address to receive a secure 1-hour password reset link.
        </p>

        {error && (
          <div className="mt-4 border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-800">
            {error}
          </div>
        )}
        {message && (
          <div className="mt-4 border border-[#A77B52]/40 bg-[#EFE9DE] px-4 py-3 text-xs text-[#242424]">
            <p>{message}</p>
            {devResetUrl && (
              <p className="mt-2 break-all">
                Development preview link:{" "}
                <Link href={devResetUrl} className="font-semibold underline">
                  Open Reset Link
                </Link>
              </p>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#77736E]">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3.5 py-2.5 text-sm focus:border-[#A77B52] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#242424] py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white hover:bg-[#A77B52] disabled:opacity-50"
          >
            {loading ? "Issuing Link..." : "Request Reset Link"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#77736E]">
          <Link href="/login" className="underline hover:text-[#242424]">
            Return to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
