"use client";

import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";

export function HomeNewsletterForm() {
  const { showToast } = useStore();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name, source: "homepage" }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        showToast(data.error || "Could not subscribe.", "error");
        return;
      }
      setName("");
      setEmail("");
      showToast(data.message || "Welcome to FURNOVA Atelier Journal.", "success");
    } catch {
      showToast("Network error while subscribing.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto mt-8 flex max-w-2xl flex-col gap-3 sm:flex-row"
    >
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Your name (optional)"
        aria-label="Your name"
        className="border border-[#E3DCD0] bg-[#FFFFFF] px-4 py-3.5 text-sm text-[#242424] placeholder:text-[#77736E] focus:border-[#A77B52] focus:outline-none sm:w-48"
      />
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Enter your email address"
        aria-label="Email address"
        className="flex-1 border border-[#E3DCD0] bg-[#FFFFFF] px-4 py-3.5 text-sm text-[#242424] placeholder:text-[#77736E] focus:border-[#A77B52] focus:outline-none"
      />
      <button
        type="submit"
        disabled={loading}
        className="inline-flex items-center justify-center gap-2 bg-[#242424] px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:bg-[#A77B52] disabled:opacity-60"
      >
        {loading ? "Joining..." : "Subscribe"}
        <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </form>
  );
}
