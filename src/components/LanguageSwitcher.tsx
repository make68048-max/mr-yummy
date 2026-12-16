"use client";

import React from "react";
import { motion } from "framer-motion";
import { Globe } from "lucide-react";
import { type Lang, useTranslation } from "@/lib/i18n";

const LANG_OPTIONS: { code: Lang; label: string }[] = [
  { code: "ar", label: "عربي" },
  { code: "fr", label: "FR" },
  { code: "en", label: "EN" },
];

export function LanguageSwitcher({ dark = false }: { dark?: boolean }) {
  const { lang, setLang } = useTranslation();

  return (
    <div
      className={`inline-flex items-center gap-0.5 rounded-full p-1 ${
        dark
          ? "border border-white/15 bg-white/10 text-white"
          : "border border-neutral-200 bg-neutral-100/90 text-neutral-700"
      }`}
      role="group"
      aria-label="Language switcher"
    >
      <Globe className="mx-1.5 h-3.5 w-3.5 shrink-0 text-[#E42E1B]" />
      {LANG_OPTIONS.map((opt) => {
        const active = lang === opt.code;
        return (
          <button
            key={opt.code}
            type="button"
            onClick={() => setLang(opt.code)}
            className={`relative rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors ${
              active
                ? "text-white"
                : dark
                  ? "text-white/75 hover:text-white"
                  : "text-neutral-600 hover:text-[#111827]"
            }`}
          >
            {active && (
              <motion.span
                layoutId="langSwitcherActivePill"
                transition={{ type: "spring", stiffness: 450, damping: 32 }}
                className="absolute inset-0 rounded-full bg-[#E42E1B] shadow-xs"
              />
            )}
            <span className="relative z-10">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
