"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useStore } from "@/components/providers/StoreProvider";

function LoginForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const nextUrl = sp.get("next") || "/account";
  const { refreshAuth, refreshCart, showToast } = useStore();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as {
        user?: { role: "CUSTOMER" | "ADMIN" };
        error?: string;
      };
      if (!res.ok || !data.user) {
        setError(data.error || "Sign in failed.");
        return;
      }
      await refreshAuth();
      await refreshCart();
      showToast("Welcome back to FURNOVA.", "success");
      if (data.user.role === "ADMIN" && nextUrl === "/account") {
        router.push("/admin");
      } else {
        router.push(nextUrl);
      }
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="border border-[#E3DCD0] bg-[#FFFFFF] p-8 sm:p-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A77B52]">
          Client Portal
        </p>
        <h1 className="mt-2 font-editorial text-4xl font-medium text-[#242424]">
          Sign In
        </h1>
        <p className="mt-2 text-sm text-[#77736E]">
          Access your saved furniture pieces, addresses, and order history.
        </p>

        {error && (
          <div className="mt-5 border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-800">
            {error}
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

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-medium text-[#77736E]">
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs text-[#A77B52] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              required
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
            {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <p className="mt-6 border-t border-[#E3DCD0] pt-5 text-center text-xs text-[#77736E]">
          New to FURNOVA?{" "}
          <Link
            href="/register"
            className="font-semibold text-[#242424] underline hover:text-[#A77B52]"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-16 text-center text-sm">Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}
