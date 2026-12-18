"use client";

import React, { useState } from "react";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";

export default function ContactPage() {
  const { showToast } = useStore();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        showToast(data.error || "Unable to send inquiry.", "error");
        return;
      }
      setSent(true);
      setName("");
      setEmail("");
      setPhone("");
      setSubject("");
      setMessage("");
      showToast(data.message || "Inquiry sent.", "success");
    } catch {
      showToast("Network error while sending message.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="max-w-2xl border-b border-[#E3DCD0] pb-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#A77B52]">
          Design Concierge
        </p>
        <h1 className="mt-2 font-editorial text-4xl font-medium text-[#242424] sm:text-5xl">
          Contact FURNOVA
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#77736E]">
          Book a private showroom tour in Bole, request bespoke upholstery swatches,
          or coordinate architectural trade &amp; residential projects.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <div className="border border-[#E3DCD0] bg-[#FFFFFF] p-7">
            <h2 className="font-editorial text-2xl text-[#242424]">
              Addis Ababa Flagship Showroom
            </h2>
            <div className="mt-5 space-y-4 text-sm text-[#77736E]">
              <p className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#A77B52]" />
                <span>
                  Bole Atlas Diplomatic Quarter, Cape Verde Street, Addis Ababa,
                  Ethiopia
                </span>
              </p>
              <p className="flex items-center gap-3">
                <Phone className="h-4 w-4 shrink-0 text-[#A77B52]" />
                <span>+251 11 667 4820 · +251 911 840 210</span>
              </p>
              <p className="flex items-center gap-3">
                <Mail className="h-4 w-4 shrink-0 text-[#A77B52]" />
                <span>concierge@furnova.com</span>
              </p>
              <p className="flex items-center gap-3">
                <Clock className="h-4 w-4 shrink-0 text-[#A77B52]" />
                <span>Mon – Sat: 9:00 AM – 7:00 PM · Sun: 11:00 AM – 5:00 PM</span>
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="space-y-4 border border-[#E3DCD0] bg-[#FFFFFF] p-7 sm:p-9"
          >
            <h2 className="font-editorial text-2xl text-[#242424]">
              Send an Inquiry
            </h2>

            {sent && (
              <div className="border border-[#A77B52]/40 bg-[#EFE9DE] px-4 py-3 text-sm text-[#242424]">
                Thank you. Our Design Concierge has logged your message and will
                respond within one business day.
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#77736E]">
                  Your Name *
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
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#77736E]">
                  Phone (Optional)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+251 9..."
                  className="mt-1.5 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3.5 py-2.5 text-sm focus:border-[#A77B52] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#77736E]">
                  Subject *
                </label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Showroom visit / Custom dimensions"
                  className="mt-1.5 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3.5 py-2.5 text-sm focus:border-[#A77B52] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#77736E]">
                Message *
              </label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="mt-1.5 w-full border border-[#E3DCD0] bg-[#F8F6F1] px-3.5 py-2.5 text-sm focus:border-[#A77B52] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="bg-[#242424] px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white transition-colors hover:bg-[#A77B52] disabled:opacity-50"
            >
              {submitting ? "Sending..." : "Send Message"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
