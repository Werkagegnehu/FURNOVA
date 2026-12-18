"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

function ResetForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const token = sp.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Unable to reset password.");
        return;
      }
      setDone(true);
      setTimeout(() => router.push("/login"), 1800);
    } catch {
      setError("Network error while updating password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="border border-[#E3DCD0] bg-[#FFFFFF] p-8 sm:p-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A77B52]">
          Security
        </p>
        <h1 className="mt-2 font-editorial text-4xl font-medium text-[#242424]">
          Choose New Password
        </h1>

        {error && (
          <div className="mt-4 border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-800">
            {error}
          </div>
        )}

        {done ? (
          <div className="mt-6 border border-[#A77B52]/40 bg-[#EFE9DE] p-4 text-sm text-[#242424]">
            Password updated. Redirecting you to sign in...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#77736E]">
                New Password *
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

            <div>
              <label className="block text-xs font-medium text-[#77736E]">
                Confirm New Password *
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="mt-1.5 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3.5 py-2.5 text-sm focus:border-[#A77B52] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading || !token}
              className="w-full bg-[#242424] py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white hover:bg-[#A77B52] disabled:opacity-50"
            >
              {loading ? "Updating..." : "Update Password"}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-[#77736E]">
          <Link href="/login" className="underline hover:text-[#242424]">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="p-16 text-center text-sm">Loading...</div>}>
      <ResetForm />
    </Suspense>
  );
}
