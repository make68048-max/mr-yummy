"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Lock, User } from "lucide-react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useTranslation } from "@/lib/i18n";

export function AdminLogin({ gateKey = "" }: { gateKey?: string }) {
  const router = useRouter();
  const { t, dir } = useTranslation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, gateKey }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid credentials");
        return;
      }
      router.refresh();
    } catch {
      setError("Connection error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-[#111827] via-[#1F2937] to-[#7F1D1D] px-4 py-10">
      <div className="mb-4">
        <LanguageSwitcher dark />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl"
      >
        <div className="text-center">
          <motion.div
            whileHover={{ scale: 1.06 }}
            className="mx-auto mb-4 h-24 w-24 overflow-hidden rounded-full bg-white p-1 shadow-lg ring-4 ring-[#E42E1B]/15"
          >
            <img
              src="/images/logo.png"
              alt="Mr. Yummy"
              className="h-full w-full rounded-full object-cover"
            />
          </motion.div>
          <h1 className="font-display text-2xl font-extrabold text-[#111827]">
            {t("loginTitle")}
          </h1>
          <p className="mt-1 text-xs font-medium text-neutral-500">
            {t("adminSubtitle")}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="font-display mb-1.5 block text-xs font-bold text-[#111827]">
              {t("usernameLabel")}
            </label>
            <div className="relative">
              <User className="absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                required
                dir="ltr"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-xl border border-neutral-200 bg-[#F7F7F8] py-2.5 pr-10 pl-3 text-left text-sm font-semibold outline-none focus:border-[#E42E1B] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="font-display mb-1.5 block text-xs font-bold text-[#111827]">
              {t("passwordLabel")}
            </label>
            <div className="relative">
              <Lock className="absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input
                type="password"
                required
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-neutral-200 bg-[#F7F7F8] py-2.5 pr-10 pl-3 text-left text-sm font-semibold outline-none focus:border-[#E42E1B] focus:bg-white"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 p-2.5 text-center text-xs font-semibold text-red-600">
              {error}
            </p>
          )}

          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.97 }}
            type="submit"
            disabled={loading}
            className="yummy-btn-primary w-full rounded-full py-3.5 text-sm font-bold disabled:opacity-50"
          >
            {loading ? t("verifying") : t("loginBtn")}
          </motion.button>
        </form>

        <div className="mt-5 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E42E1B] hover:underline"
          >
            {dir === "rtl" ? (
              <ArrowRight className="h-3.5 w-3.5" />
            ) : (
              <ArrowLeft className="h-3.5 w-3.5" />
            )}
            {t("backToStorefront")}
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
