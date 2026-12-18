"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "@/components/providers/StoreProvider";

export default function RegisterPage() {
  const router = useRouter();
  const { refreshAuth, refreshCart, showToast } = useStore();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Registration failed.");
        return;
      }
      await refreshAuth();
      await refreshCart();
      showToast("Your FURNOVA account is ready.", "success");
      router.push("/account");
    } catch {
      setError("Network error during registration.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="border border-[#E3DCD0] bg-[#FFFFFF] p-8 sm:p-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A77B52]">
          Collector Membership
        </p>
        <h1 className="mt-2 font-editorial text-4xl font-medium text-[#242424]">
          Create Account
        </h1>
        <p className="mt-2 text-sm text-[#77736E]">
          Save favorite silhouettes, manage delivery addresses, and track orders.
        </p>

        {error && (
          <div className="mt-5 border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#77736E]">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3.5 py-2.5 text-sm focus:border-[#A77B52] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#77736E]">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3.5 py-2.5 text-sm focus:border-[#A77B52] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#77736E]">
              Ethiopian / Mobile Phone (Optional)
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+251 911 234 567"
              className="mt-1.5 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3.5 py-2.5 text-sm focus:border-[#A77B52] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#77736E]">
              Password * (min 8 chars with letter &amp; number)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3.5 py-2.5 text-sm focus:border-[#A77B52] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#242424] py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white transition-colors hover:bg-[#A77B52] disabled:opacity-50"
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <p className="mt-6 border-t border-[#E3DCD0] pt-5 text-center text-xs text-[#77736E]">
          Already registered?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#242424] underline hover:text-[#A77B52]"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
