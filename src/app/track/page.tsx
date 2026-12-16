"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Search, Truck } from "lucide-react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useTranslation } from "@/lib/i18n";

export default function TrackLookupPage() {
  const router = useRouter();
  const { t, dir } = useTranslation();
  const [code, setCode] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (cleaned) {
      router.push(`/track/${encodeURIComponent(cleaned)}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F7F8] px-4 py-12 text-[#111827]">
      <div className="mx-auto max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-bold text-[#E42E1B] hover:underline"
          >
            {dir === "rtl" ? (
              <ArrowRight className="h-4 w-4" />
            ) : (
              <ArrowLeft className="h-4 w-4" />
            )}
            {t("backToMenu")}
          </Link>
          <LanguageSwitcher />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="yummy-card rounded-3xl p-7 text-center"
        >
          <motion.div
            whileHover={{ scale: 1.06 }}
            className="mx-auto mb-4 h-24 w-24 overflow-hidden rounded-full bg-white p-1 shadow-md ring-2 ring-[#E42E1B]/20"
          >
            <img
              src="/images/logo.png"
              alt="Mr. Yummy"
              className="h-full w-full rounded-full object-cover"
            />
          </motion.div>
          <h1 className="font-display text-2xl font-extrabold text-[#111827]">
            {t("trackHeading")}
          </h1>
          <p className="mt-1 text-sm text-neutral-500">{t("trackSub")}</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-3">
            <div className="relative">
              <Search className="absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                dir="ltr"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="YUM-1001"
                className="font-brand w-full rounded-full border border-neutral-200 bg-[#F7F7F8] py-3 pr-10 pl-4 text-center text-base font-bold uppercase outline-none focus:border-[#E42E1B] focus:bg-white"
              />
            </div>
            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.97 }}
              type="submit"
              className="yummy-btn-primary flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold"
            >
              <Truck className="h-4 w-4" />
              {t("showOrderStatus")}
            </motion.button>
          </form>

          <p className="mt-5 text-xs text-neutral-500">
            {t("sampleCode")}{" "}
            <Link
              href="/track/YUM-1001"
              className="font-brand font-bold text-[#E42E1B] underline"
            >
              YUM-1001
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
