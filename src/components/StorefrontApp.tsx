"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Flame,
  Instagram,
  MapPin,
  Percent,
  Phone,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Tag,
  Truck,
  X,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import type { Product, StorefrontPayload } from "@/lib/types";
import { CartDrawer } from "./CartDrawer";
import { HorizontalScrollRow } from "./HorizontalScrollRow";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { type CartEntry, ProductModal } from "./ProductModal";

interface StorefrontAppProps {
  initialData: StorefrontPayload;
}

const MENU_SHEETS = [
  { title: "منيو البيتزا (Our Pizza)", src: "/images/menu/menu-pizza.jpg" },
  {
    title: "وجبات الدجاج المقلي والمشوي",
    src: "/images/menu/menu-chicken.jpg",
  },
  {
    title: "الطاكوس والسيجنيتشر والسندويشات",
    src: "/images/menu/menu-tacos-sandwiches.jpg",
  },
  {
    title: "البرغر والوجبات الخفيفة (Burgers & Snacks)",
    src: "/images/menu/menu-burgers-snacks.jpg",
  },
];

export function StorefrontApp({ initialData }: StorefrontAppProps) {
  const { t, pickText, dir } = useTranslation();
  const [data, setData] = useState<StorefrontPayload>(initialData);

  useEffect(() => {
    setData(initialData);
  }, [initialData]);

  const refreshStorefront = useCallback(async () => {
    try {
      const res = await fetch("/api/storefront", { cache: "no-store" });
      if (res.ok) {
        const fresh = (await res.json()) as StorefrontPayload;
        setData(fresh);
      }
    } catch {
      // ignore background sync failures
    }
  }, []);

  useEffect(() => {
    void refreshStorefront();

    const onFocus = () => void refreshStorefront();
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void refreshStorefront();
      }
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);

    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      bc = new BroadcastChannel("mr_yummy_sync");
      bc.onmessage = () => void refreshStorefront();
    }

    const poll = setInterval(() => void refreshStorefront(), 15000);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
      bc?.close();
      clearInterval(poll);
    };
  }, [refreshStorefront]);
  const [selectedBranchId, setSelectedBranchId] = useState<number>(
    initialData.branches.find((b) => b.is_open)?.id ||
      initialData.branches[0]?.id ||
      1
  );
  const [activeCategoryId, setActiveCategoryId] = useState<number | "all">(
    "all"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [bannerIndex, setBannerIndex] = useState(0);

  const [cart, setCart] = useState<CartEntry[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [modalProduct, setModalProduct] = useState<Product | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [preAppliedCoupon, setPreAppliedCoupon] = useState<string | undefined>(
    undefined
  );
  const [lightboxSheet, setLightboxSheet] = useState<{
    title: string;
    src: string;
  } | null>(null);
  const [justAddedId, setJustAddedId] = useState<number | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 2400);
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem("mr_yummy_cart_v1");
      if (saved) {
        setCart(JSON.parse(saved) as CartEntry[]);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("mr_yummy_cart_v1", JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    if (data.banners.length <= 1) return;
    const tmr = setInterval(() => {
      setBannerIndex((i) => (i + 1) % data.banners.length);
    }, 6500);
    return () => clearInterval(tmr);
  }, [data.banners.length]);

  const {
    settings,
    branches,
    categories,
    products,
    promotions,
    publicCoupons,
    banners,
    deliveryZones,
  } = data;

  const activeBranch =
    branches.find((b) => b.id === selectedBranchId) || branches[0];

  const branchProducts = useMemo(
    () =>
      products.filter(
        (p) =>
          p.branch_ids.length === 0 || p.branch_ids.includes(selectedBranchId)
      ),
    [products, selectedBranchId]
  );

  const bestSellers = useMemo(
    () => branchProducts.filter((p) => p.is_featured),
    [branchProducts]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return branchProducts.filter((p) => {
      if (activeCategoryId !== "all" && p.category_id !== activeCategoryId) {
        return false;
      }
      if (!q) return true;
      return (
        p.name_ar.toLowerCase().includes(q) ||
        p.name_fr.toLowerCase().includes(q) ||
        p.description_ar.toLowerCase().includes(q)
      );
    });
  }, [branchProducts, activeCategoryId, searchQuery]);

  const groupedByCategory = useMemo(() => {
    const catsToShow =
      activeCategoryId === "all"
        ? categories
        : categories.filter((c) => c.id === activeCategoryId);
    return catsToShow
      .map((cat) => ({
        category: cat,
        items: filteredProducts.filter((p) => p.category_id === cat.id),
      }))
      .filter((g) => g.items.length > 0);
  }, [categories, filteredProducts, activeCategoryId]);

  const handleAddToCart = (entry: CartEntry) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.uid === entry.uid);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = {
          ...copy[idx],
          quantity: copy[idx].quantity + entry.quantity,
        };
        return copy;
      }
      return [...prev, entry];
    });
    setJustAddedId(entry.product.id);
    setTimeout(() => setJustAddedId(null), 1100);
    triggerToast(
      `${t("addedToCart")}: ${pickText(entry.product.name_ar, entry.product.name_fr)}`
    );
  };

  const handleQuickAdd = (product: Product) => {
    if (!product.is_available) return;
    if (product.variants.length > 0 || product.addons.length > 0) {
      setModalProduct(product);
      return;
    }
    const unitPrice =
      product.discount_price !== null &&
      product.discount_price < product.base_price
        ? product.discount_price
        : product.base_price;
    handleAddToCart({
      uid: `${product.id}-base--`,
      product,
      variant: null,
      addons: [],
      quantity: 1,
      notes: "",
      unitTotal: unitPrice,
    });
  };

  const handleUpdateQty = (uid: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.uid === uid
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleCopyCoupon = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    setPreAppliedCoupon(code);
    triggerToast(`${t("couponAppliedToast")}: ${code}`);
    setTimeout(() => setCopiedCode(null), 2500);
  };

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);
  const cartTotal = cart.reduce((s, i) => s + i.unitTotal * i.quantity, 0);
  const currentBanner = banners[bannerIndex] || banners[0];

  const getProductPromoDiscount = (product: Product): number | null => {
    if (
      product.discount_price !== null &&
      product.discount_price < product.base_price
    ) {
      return product.discount_price;
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-[#F7F7F8] text-[#111827]">
      {/* 1. Top Announcement Bar */}
      {settings.announcement_enabled === "1" && settings.announcement_text && (
        <motion.div
          key={settings.announcement_text + settings.announcement_bg}
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="px-4 py-2 text-center text-xs font-semibold text-white sm:text-[13px]"
          style={{ backgroundColor: settings.announcement_bg || "#E42E1B" }}
        >
          {settings.announcement_text}
        </motion.div>
      )}

      {/* Paused Orders Banner */}
      {settings.accepting_orders !== "1" && settings.pause_message && (
        <div className="bg-amber-500 px-4 py-2 text-center text-xs font-extrabold text-[#111827] sm:text-sm">
          ⚠️ {settings.pause_message}
        </div>
      )}

      {/* 2. Sleek Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2.5 px-4 py-2.5 sm:px-6">
          {/* Prominent Brand Logo */}
          <a href="#" className="group flex items-center gap-3">
            <motion.div
              whileHover={{ scale: 1.07, rotate: -3 }}
              whileTap={{ scale: 0.95 }}
              className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full bg-white p-0.5 shadow-md ring-2 ring-[#E42E1B]/25 transition group-hover:ring-[#E42E1B] sm:h-16 sm:w-16"
            >
              <img
                src="/images/logo.png"
                alt="Mr. Yummy Batna"
                className="h-full w-full rounded-full object-cover"
              />
            </motion.div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-brand text-xl font-extrabold tracking-tight text-[#111827] sm:text-2xl">
                  Mr. <span className="text-[#E42E1B]">Yummy</span>
                </span>
                <span className="hidden rounded-full bg-[#FFF1EF] px-2.5 py-0.5 text-[11px] font-bold text-[#E42E1B] sm:inline-block">
                  {t("batnaTag")}
                </span>
              </div>
              <p className="font-brand hidden text-[11px] font-medium text-neutral-500 sm:block">
                {t("brandSubtitle")}
              </p>
            </div>
          </a>

          {/* Branch Picker Pill (Desktop) */}
          <div className="hidden items-center gap-2 rounded-full border border-neutral-200 bg-[#F7F7F8] px-3.5 py-2 lg:flex">
            <MapPin className="h-4 w-4 text-[#E42E1B]" />
            <select
              value={selectedBranchId}
              onChange={(e) => setSelectedBranchId(Number(e.target.value))}
              className="max-w-[230px] truncate bg-transparent text-xs font-bold text-[#111827] outline-none"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {pickText(b.name_ar, b.name_fr)}
                </option>
              ))}
            </select>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                activeBranch?.is_open
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-red-50 text-red-700"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  activeBranch?.is_open
                    ? "animate-pulse bg-emerald-500"
                    : "bg-red-500"
                }`}
              />
              {activeBranch?.is_open ? t("openNow") : t("closed")}
            </span>
          </div>

            {/* Right Controls: Language Switcher + Track + Cart */}
          <div className="flex items-center gap-2">
            <div className="hidden sm:block">
              <LanguageSwitcher />
            </div>

            <Link
              href="/track"
              className="yummy-btn-secondary hidden items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold md:inline-flex"
            >
              <Truck className="h-4 w-4 text-[#E42E1B]" />
              {t("trackOrder")}
            </Link>

            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => setCartOpen(true)}
              className="yummy-btn-primary inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold sm:px-5 sm:text-sm"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>{t("cart")}</span>
              {cartCount > 0 && (
                <motion.span
                  key={cartCount}
                  initial={{ scale: 1.35 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 500, damping: 20 }}
                  className="tabular-nums rounded-full bg-white px-2 py-0.5 text-xs font-extrabold text-[#E42E1B]"
                >
                  {cartCount} • {cartTotal} {t("currency")}
                </motion.span>
              )}
            </motion.button>
          </div>
        </div>

        {/* Mobile Branch + Language Strip */}
        <div className="flex items-center justify-between gap-2 border-t border-neutral-100 bg-[#F7F7F8] px-4 py-1.5 lg:hidden">
          <div className="flex min-w-0 items-center gap-1.5 text-xs">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#E42E1B]" />
            <select
              value={selectedBranchId}
              onChange={(e) => setSelectedBranchId(Number(e.target.value))}
              className="max-w-[170px] truncate bg-transparent text-xs font-semibold text-[#111827] outline-none sm:max-w-xs"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {pickText(b.name_ar, b.name_fr)}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <div className="sm:hidden">
              <LanguageSwitcher />
            </div>
            <Link
              href="/track"
              className="shrink-0 text-xs font-bold text-[#E42E1B] hover:underline"
            >
              {t("trackOrderShort")}
            </Link>
          </div>
        </div>
      </header>

      {/* 3. Animated Restaurant Hero Showcase */}
      <section className="mx-auto max-w-7xl px-4 pt-5 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-[#141416] text-white shadow-xl">
          <AnimatePresence mode="wait">
            <motion.img
              key={currentBanner?.id || "default-hero"}
              src={currentBanner?.image_url || "/images/food/hero-feast.jpg"}
              alt={currentBanner?.title_ar || "Mr. Yummy Batna"}
              initial={{ opacity: 0.4, scale: 1.06 }}
              animate={{ opacity: 0.78, scale: 1 }}
              exit={{ opacity: 0.3 }}
              transition={{ duration: 0.7, ease: "easeOut" }}
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
          </AnimatePresence>

          <div
            className={`absolute inset-0 ${
              currentBanner?.theme_style === "crimson"
                ? dir === "rtl"
                  ? "bg-gradient-to-l from-[#7F1D1D] via-[#7F1D1D]/85 to-[#111827]/35"
                  : "bg-gradient-to-r from-[#7F1D1D] via-[#7F1D1D]/85 to-[#111827]/35"
                : currentBanner?.theme_style === "gold"
                  ? dir === "rtl"
                    ? "bg-gradient-to-l from-[#1C1917] via-[#451A03]/85 to-[#111827]/35"
                    : "bg-gradient-to-r from-[#1C1917] via-[#451A03]/85 to-[#111827]/35"
                  : dir === "rtl"
                    ? "bg-gradient-to-l from-[#111827] via-[#111827]/88 to-[#111827]/35"
                    : "bg-gradient-to-r from-[#111827] via-[#111827]/88 to-[#111827]/35"
            }`}
          />

          <div className="relative grid grid-cols-1 items-center gap-6 px-6 py-9 sm:px-10 sm:py-12 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-8">
              {/* Prominent Animated Logo Medallion */}
              <div className="flex flex-wrap items-center gap-4">
                {settings.hero_show_logo === "1" && (
                  <motion.div
                    initial={{ scale: 0.85, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 260, damping: 20 }}
                    whileHover={{ scale: 1.06, rotate: 3 }}
                    className="h-24 w-24 shrink-0 overflow-hidden rounded-full bg-white p-1 shadow-2xl ring-4 ring-white/25 sm:h-28 sm:w-28"
                  >
                    <img
                      src="/images/logo.png"
                      alt="Mr. Yummy Logo"
                      className="h-full w-full rounded-full object-cover"
                    />
                  </motion.div>
                )}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {currentBanner?.badge_text && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#E42E1B] px-3 py-1 text-xs font-bold text-white shadow">
                        <Flame className="h-3.5 w-3.5" />
                        {currentBanner.badge_text}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-amber-300 backdrop-blur">
                      <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                      {t("followersStat")}
                    </span>
                  </div>
                  <p className="font-brand text-xs font-semibold tracking-wide text-white/80 sm:text-sm">
                    {settings.tagline}
                  </p>
                </div>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={currentBanner?.id || "hero-text"}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.35 }}
                  className="space-y-3"
                >
                  <h1 className="font-display text-3xl leading-tight font-extrabold sm:text-5xl">
                    {currentBanner?.title_ar || t("browseMenuCta")}
                  </h1>
                  <p className="max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">
                    {currentBanner?.subtitle_ar || settings.tagline}
                  </p>
                </motion.div>
              </AnimatePresence>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <motion.a
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  href={currentBanner?.cta_link || "#menu"}
                  className="yummy-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold"
                >
                  <ShoppingBag className="h-4 w-4" />
                  {currentBanner?.cta_text_ar || t("browseMenuCta")}
                </motion.a>
                <motion.a
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  href="#branches"
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
                >
                  <Clock className="h-4 w-4 text-amber-300" />
                  {t("deliveryTime")}
                </motion.a>
              </div>
            </div>

            {banners.length > 1 && (
              <div className="flex items-end justify-end gap-2 lg:col-span-4 lg:self-end">
                <div className="flex items-center gap-2 rounded-full bg-black/45 px-3 py-2 backdrop-blur-md">
                  <button
                    type="button"
                    aria-label="Previous"
                    onClick={() =>
                      setBannerIndex(
                        (bannerIndex - 1 + banners.length) % banners.length
                      )
                    }
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-[#E42E1B]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <div className="flex gap-1.5 px-1">
                    {banners.map((b, idx) => (
                      <button
                        key={b.id}
                        type="button"
                        aria-label={`Banner ${idx + 1}`}
                        onClick={() => setBannerIndex(idx)}
                        className={`h-2 rounded-full transition-all ${
                          idx === bannerIndex
                            ? "w-6 bg-[#E42E1B]"
                            : "w-2 bg-white/45"
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    aria-label="Next"
                    onClick={() =>
                      setBannerIndex((bannerIndex + 1) % banners.length)
                    }
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-[#E42E1B]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4. Visual Categories Carousel */}
      <section className="mx-auto max-w-7xl px-4 pt-7 sm:px-6">
        <HorizontalScrollRow listClassName="gap-3 pb-2">
          <motion.button
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={() => {
              setActiveCategoryId("all");
              document
                .getElementById("menu")
                ?.scrollIntoView({ behavior: "smooth" });
            }}
            className={`group flex w-24 shrink-0 flex-col items-center rounded-2xl border p-2.5 text-center transition sm:w-28 ${
              activeCategoryId === "all"
                ? "border-[#E42E1B] bg-[#FFF1EF] text-[#E42E1B] shadow-xs"
                : "border-neutral-200/80 bg-white text-neutral-700 hover:border-neutral-300"
            }`}
          >
            <div className="mb-2 h-14 w-14 overflow-hidden rounded-2xl bg-neutral-100 p-0.5 shadow-xs">
              <img
                src="/images/logo.png"
                alt={t("allMenu")}
                className="h-full w-full rounded-xl object-cover"
              />
            </div>
            <span className="text-xs font-bold leading-tight">
              {t("allMenu")}
            </span>
          </motion.button>

          {categories.map((cat) => {
            const count = branchProducts.filter(
              (p) => p.category_id === cat.id
            ).length;
            if (count === 0) return null;
            const active = activeCategoryId === cat.id;
            return (
              <motion.button
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.96 }}
                key={cat.id}
                type="button"
                onClick={() => {
                  setActiveCategoryId(cat.id);
                  document
                    .getElementById("menu")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
                className={`group flex w-28 shrink-0 flex-col items-center rounded-2xl border p-2.5 text-center transition sm:w-32 ${
                  active
                    ? "border-[#E42E1B] bg-[#FFF1EF] text-[#E42E1B] shadow-xs"
                    : "border-neutral-200/80 bg-white text-neutral-700 hover:border-neutral-300"
                }`}
              >
                <div className="mb-2 h-14 w-14 overflow-hidden rounded-2xl bg-neutral-100 shadow-xs">
                  <img
                    src={cat.image_url || "/images/logo.png"}
                    alt={pickText(cat.name_ar, cat.name_fr)}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>
                <span className="line-clamp-2 text-xs font-bold leading-tight">
                  {pickText(cat.name_ar, cat.name_fr)}
                </span>
              </motion.button>
            );
          })}
        </HorizontalScrollRow>
      </section>

      {/* 5. Promotions & Coupons */}
      {(settings.show_promos_section === "1" && promotions.length > 0) ||
      (settings.show_coupons_section === "1" && publicCoupons.length > 0) ? (
        <motion.section
          id="coupons"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.45 }}
          className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-5"
        >
          {settings.show_promos_section === "1" && promotions.length > 0 && (
            <div>
              <div className="mb-3.5 flex items-center justify-between">
                <h2 className="font-display flex items-center gap-2 text-xl font-extrabold text-[#111827] sm:text-2xl">
                  <Sparkles className="h-5 w-5 text-[#E42E1B]" />
                  {t("promotionsTitle")}
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {promotions.map((promo) => (
                  <motion.div
                    whileHover={{ y: -3 }}
                    key={promo.id}
                    className="yummy-card flex flex-col overflow-hidden rounded-2xl sm:flex-row"
                  >
                    <img
                      src={promo.image_url || "/images/food/broasted-chicken.jpg"}
                      alt={promo.title_ar}
                      className="h-40 w-full shrink-0 object-cover sm:h-auto sm:w-44"
                    />
                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <span className="inline-block rounded-full bg-[#FFF1EF] px-3 py-0.5 text-[11px] font-bold text-[#E42E1B]">
                          {promo.badge_text}
                        </span>
                        <h3 className="font-display mt-2 text-base font-bold text-[#111827] sm:text-lg">
                          {promo.title_ar}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-neutral-500">
                          {promo.subtitle_ar}
                        </p>
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="text-xs font-bold text-[#E42E1B]">
                          {promo.promo_type === "percentage"
                            ? `${t("discountPercent")} ${promo.discount_value}%`
                            : promo.bundle_price
                              ? `${t("startingFrom")} ${promo.bundle_price} ${t("currency")}`
                              : t("specialOffer")}
                        </span>
                        <a
                          href="#menu"
                          className="yummy-btn-dark rounded-full px-4 py-1.5 text-xs font-bold"
                        >
                          {t("orderNow")}
                        </a>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {settings.show_coupons_section === "1" && publicCoupons.length > 0 && (
            <div className="rounded-2xl border border-neutral-200/80 bg-white p-4 sm:p-5 shadow-xs">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display flex items-center gap-2 text-base font-bold text-[#111827]">
                  <Tag className="h-4 w-4 text-[#E42E1B]" />
                  {t("activeCouponsTitle")}
                </h3>
                {settings.loyalty_note && (
                  <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                    {settings.loyalty_note}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {publicCoupons.map((c) => (
                  <motion.button
                    whileHover={{ y: -2, scale: 1.01 }}
                    whileTap={{ scale: 0.97 }}
                    key={c.id}
                    type="button"
                    onClick={() => handleCopyCoupon(c.code)}
                    className="group flex flex-col justify-between rounded-2xl border border-dashed border-[#E42E1B]/35 bg-[#FFF1EF]/45 p-3.5 text-start transition hover:border-[#E42E1B] hover:bg-[#FFF1EF]"
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="font-brand rounded-lg bg-[#E42E1B] px-2.5 py-0.5 text-xs font-bold text-white shadow-xs">
                        {c.code}
                      </span>
                      <span className="flex items-center gap-1 text-[11px] font-bold text-[#E42E1B]">
                        {copiedCode === c.code ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedCode === c.code ? t("copied") : t("copyAndApply")}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-neutral-600">
                      {c.description_ar}
                    </p>
                  </motion.button>
                ))}
              </div>
            </div>
          )}
        </motion.section>
      ) : null}

      {/* 6. Best Sellers Carousel */}
      {settings.show_best_sellers === "1" && bestSellers.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.45 }}
          className="mx-auto max-w-7xl px-4 py-4 sm:px-6"
        >
          <div className="mb-3.5 flex items-center justify-between">
            <h2 className="font-display flex items-center gap-2 text-xl font-extrabold text-[#111827] sm:text-2xl">
              <Flame className="h-5 w-5 text-[#E42E1B]" />
              {t("bestSellersTitle")}
            </h2>
          </div>
          <HorizontalScrollRow listClassName="gap-4 pb-3">
            {bestSellers.slice(0, 10).map((product) => {
              const disc = getProductPromoDiscount(product);
              const isJustAdded = justAddedId === product.id;
              return (
                <motion.div
                  whileHover={{ y: -4 }}
                  key={product.id}
                  onClick={() => setModalProduct(product)}
                  className="yummy-card group w-64 shrink-0 cursor-pointer overflow-hidden rounded-2xl sm:w-72"
                >
                  <div className="relative h-40 overflow-hidden bg-neutral-100">
                    <img
                      src={product.image_url || "/images/logo.png"}
                      alt={pickText(product.name_ar, product.name_fr)}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    {product.badge_text && (
                      <span className="absolute top-2.5 right-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-bold text-[#111827] shadow-sm backdrop-blur">
                        {product.badge_text}
                      </span>
                    )}
                    {disc !== null && (
                      <span className="absolute top-2.5 left-2.5 rounded-full bg-[#E42E1B] px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm">
                        <Percent className="inline h-3 w-3" /> {t("offerTag")}
                      </span>
                    )}
                    <motion.button
                      whileHover={{ scale: 1.12 }}
                      whileTap={{ scale: 0.88 }}
                      type="button"
                      aria-label={t("addToCartBtn")}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleQuickAdd(product);
                      }}
                      className={`absolute bottom-2.5 left-2.5 flex h-9 w-9 items-center justify-center rounded-full shadow-md transition ${
                        isJustAdded
                          ? "bg-emerald-500 text-white"
                          : "bg-white text-[#E42E1B] hover:bg-[#E42E1B] hover:text-white"
                      }`}
                    >
                      {isJustAdded ? (
                        <Check className="h-5 w-5" />
                      ) : (
                        <Plus className="h-5 w-5" />
                      )}
                    </motion.button>
                  </div>
                  <div className="p-3.5">
                    <h3 className="font-display truncate text-sm font-bold text-[#111827]">
                      {pickText(product.name_ar, product.name_fr)}
                    </h3>
                    <p className="mt-1 line-clamp-2 h-8 text-xs text-neutral-500">
                      {product.description_ar}
                    </p>
                    <div className="mt-2.5 flex items-baseline gap-2">
                      <span className="tabular-nums text-base font-extrabold text-[#111827]">
                        {disc ?? product.base_price}{" "}
                        <span className="text-xs font-bold text-[#E42E1B]">
                          {t("currency")}
                        </span>
                      </span>
                      {disc !== null && (
                        <span className="tabular-nums text-xs text-neutral-400 line-through">
                          {product.base_price} {t("currency")}
                        </span>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </HorizontalScrollRow>
        </motion.section>
      )}

      {/* 7. Full Menu Section with Animated Category Pills */}
      <section id="menu" className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-2xl font-extrabold text-[#111827]">
              {t("fullMenuTitle")}
            </h2>
            <p className="mt-0.5 text-sm text-neutral-500">
              {t("fullMenuSub")}
            </p>
          </div>
          <div className="relative w-full sm:w-80">
            <Search
              className={`absolute top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400 ${
                dir === "rtl" ? "right-3.5" : "left-3.5"
              }`}
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("searchPlaceholder")}
              className={`w-full rounded-full border border-neutral-200 bg-white py-2.5 text-sm font-medium shadow-2xs outline-none transition focus:border-[#E42E1B] ${
                dir === "rtl" ? "pr-10 pl-4" : "pl-10 pr-4"
              }`}
            />
          </div>
        </div>

        {/* Sticky Animated Category Pills */}
        <HorizontalScrollRow
          compact
          className="sticky top-[74px] z-30 -mx-4 mb-6 bg-[#F7F7F8]/95 px-4 py-2.5 backdrop-blur-md sm:-mx-6 sm:px-6"
          listClassName="gap-2"
        >
          <button
            type="button"
            onClick={() => setActiveCategoryId("all")}
            className={`relative shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
              activeCategoryId === "all"
                ? "text-white"
                : "border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300"
            }`}
          >
            {activeCategoryId === "all" && (
              <motion.span
                layoutId="activeCategoryPill"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-full bg-[#111827] shadow-sm"
              />
            )}
            <span className="relative z-10">
              {t("all")} ({branchProducts.length})
            </span>
          </button>
          {categories.map((cat) => {
            const count = branchProducts.filter(
              (p) => p.category_id === cat.id
            ).length;
            if (count === 0) return null;
            const active = activeCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategoryId(cat.id)}
                className={`relative flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
                  active
                    ? "text-white"
                    : "border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="activeCategoryPill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#E42E1B] shadow-sm"
                  />
                )}
                <span className="relative z-10">
                  {pickText(cat.name_ar, cat.name_fr)}
                </span>
                <span
                  className={`tabular-nums relative z-10 rounded-full px-1.5 py-0.5 text-[10px] ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-neutral-100 text-neutral-500"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </HorizontalScrollRow>

        {/* Product Grid */}
        {groupedByCategory.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-neutral-300 bg-white p-12 text-center">
            <p className="font-display text-base font-bold text-neutral-500">
              {t("noResults")}
            </p>
          </div>
        ) : (
          <div className="space-y-10">
            {groupedByCategory.map(({ category, items }) => (
              <div key={category.id} id={`cat-${category.slug}`}>
                <div className="mb-4 flex items-baseline justify-between border-b border-neutral-200/80 pb-2.5">
                  <div>
                    <h3 className="font-display text-xl font-extrabold text-[#111827]">
                      {pickText(category.name_ar, category.name_fr)}
                    </h3>
                    <p className="text-xs text-neutral-500">
                      {category.description_ar}
                    </p>
                  </div>
                  <span className="font-brand hidden text-xs font-semibold tracking-wider text-neutral-400 uppercase sm:inline">
                    {category.name_fr}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((product) => {
                    const disc = getProductPromoDiscount(product);
                    const minPrice =
                      product.variants.length > 0
                        ? Math.min(...product.variants.map((v) => v.price))
                        : product.base_price;
                    const displayPrice = disc ?? minPrice;
                    const isJustAdded = justAddedId === product.id;

                    return (
                      <motion.div
                        key={product.id}
                        initial={{ opacity: 0, y: 12 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.08 }}
                        transition={{ duration: 0.28 }}
                        whileHover={product.is_available ? { y: -3 } : undefined}
                        onClick={() =>
                          product.is_available && setModalProduct(product)
                        }
                        className={`yummy-card group flex justify-between gap-3.5 rounded-2xl p-3.5 ${
                          product.is_available
                            ? "cursor-pointer"
                            : "opacity-55 grayscale"
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {product.badge_text && product.is_available && (
                                <span className="rounded-full bg-[#FFF1EF] px-2 py-0.5 text-[10px] font-bold text-[#E42E1B]">
                                  {product.badge_text}
                                </span>
                              )}
                            </div>
                            <h4 className="font-display mt-1 truncate text-[15px] font-bold text-[#111827]">
                              {pickText(product.name_ar, product.name_fr)}
                            </h4>
                            <p className="font-brand truncate text-[11px] font-medium text-neutral-400">
                              {product.name_fr}
                            </p>
                            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-neutral-500">
                              {product.description_ar}
                            </p>
                          </div>

                          <div className="mt-3 flex items-baseline gap-1.5">
                            {product.variants.length > 0 && (
                              <span className="text-[11px] font-medium text-neutral-400">
                                {t("startingFrom")}
                              </span>
                            )}
                            <span className="tabular-nums text-base font-extrabold text-[#111827]">
                              {displayPrice}{" "}
                              <span className="text-xs font-bold text-[#E42E1B]">
                                {t("currency")}
                              </span>
                            </span>
                            {disc !== null && (
                              <span className="tabular-nums text-xs text-neutral-400 line-through">
                                {product.base_price}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl bg-neutral-100 sm:h-30 sm:w-30">
                          <img
                            src={product.image_url || "/images/logo.png"}
                            alt={pickText(product.name_ar, product.name_fr)}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                          {!product.is_available ? (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/65 text-center text-[11px] font-bold text-white">
                              {t("outOfStock")}
                            </div>
                          ) : (
                            <motion.button
                              whileHover={{ scale: 1.12 }}
                              whileTap={{ scale: 0.86 }}
                              type="button"
                              aria-label={t("addToCartBtn")}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleQuickAdd(product);
                              }}
                              className={`absolute bottom-2 flex h-8 w-8 items-center justify-center rounded-full shadow-md transition ${
                                dir === "rtl" ? "left-2" : "right-2"
                              } ${
                                isJustAdded
                                  ? "bg-emerald-500 text-white"
                                  : "bg-white text-[#E42E1B] hover:bg-[#E42E1B] hover:text-white"
                              }`}
                            >
                              {isJustAdded ? (
                                <Check className="h-4 w-4" />
                              ) : (
                                <Plus className="h-4 w-4" />
                              )}
                            </motion.button>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 8. Official Menu Posters Lightbox */}
      {settings.show_menu_sheets_gallery === "1" && (
        <section className="border-t border-neutral-200/80 bg-white py-10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <h2 className="font-display mb-1 text-xl font-extrabold text-[#111827]">
              {t("menuPostersTitle")}
            </h2>
            <p className="mb-5 text-sm text-neutral-500">
              {t("menuPostersSub")}
            </p>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {MENU_SHEETS.map((sheet) => (
                <motion.button
                  whileHover={{ y: -4 }}
                  whileTap={{ scale: 0.98 }}
                  key={sheet.src}
                  type="button"
                  onClick={() => setLightboxSheet(sheet)}
                  className="yummy-card group overflow-hidden rounded-2xl text-start"
                >
                  <img
                    src={sheet.src}
                    alt={sheet.title}
                    className="h-52 w-full object-cover object-top transition duration-300 group-hover:scale-105"
                  />
                  <div className="bg-white px-3.5 py-2.5 text-xs font-bold text-[#111827]">
                    {sheet.title}
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 9. Branches & Footer */}
      {settings.show_branches_section === "1" && (
        <section id="branches" className="bg-[#111827] py-12 text-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 overflow-hidden rounded-full bg-white p-1 shadow-lg ring-2 ring-white/20">
                  <img
                    src="/images/logo.png"
                    alt="Mr. Yummy"
                    className="h-full w-full rounded-full object-cover"
                  />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-extrabold">
                    {t("branchesTitle")}
                  </h2>
                  <p className="text-sm text-neutral-400">{t("branchesSub")}</p>
                </div>
              </div>
              <motion.a
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                href={settings.instagram_url}
                target="_blank"
                rel="noreferrer"
                className="yummy-btn-primary inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold"
              >
                <Instagram className="h-4 w-4" />
                @mr_yummy_batna
              </motion.a>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {branches.map((branch) => (
                <div
                  key={branch.id}
                  className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-base font-bold text-white">
                        {pickText(branch.name_ar, branch.name_fr)}
                      </h3>
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-neutral-300">
                        <MapPin className="h-4 w-4 shrink-0 text-[#E42E1B]" />
                        {pickText(branch.address_ar, branch.address_fr)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                        branch.is_open
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-red-500/20 text-red-300"
                      }`}
                    >
                      {branch.is_open ? t("openForOrders") : t("closed")}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 text-xs text-neutral-300">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">
                      <Clock className="h-3.5 w-3.5 text-amber-400" />
                      {branch.weekday_hours}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">
                      <Clock className="h-3.5 w-3.5 text-amber-400" />
                      {branch.friday_hours}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {branch.phones.map((ph) => (
                      <a
                        key={ph}
                        href={`tel:${ph}`}
                        dir="ltr"
                        className="tabular-nums inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white transition hover:border-[#E42E1B] hover:bg-[#E42E1B]"
                      >
                        <Phone className="h-3 w-3" />
                        {ph}
                      </a>
                    ))}
                    {branch.maps_url && (
                      <a
                        href={branch.maps_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-amber-300 transition hover:bg-white/20"
                      >
                        {t("openOnMap")} ↗
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#0B0F17] px-4 py-6 text-center text-xs text-neutral-400">
        <p className="font-brand text-sm font-bold text-white">
          © {new Date().getFullYear()} Mr. Yummy Batna — Fresh &amp; Tasty
        </p>
        <p className="mt-1">{settings.student_discount_note}</p>
      </footer>

      {/* Mobile Floating Cart Pill */}
      <AnimatePresence>
        {cartCount > 0 && !cartOpen && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            className="fixed right-4 bottom-4 left-4 z-40 sm:hidden"
          >
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="yummy-btn-primary flex w-full items-center justify-between rounded-full px-5 py-3.5"
            >
              <span className="flex items-center gap-2 text-sm font-bold">
                <ShoppingBag className="h-5 w-5" />
                {t("viewCart")} ({cartCount})
              </span>
              <span className="tabular-nums rounded-full bg-white px-3 py-1 text-sm font-extrabold text-[#E42E1B]">
                {cartTotal} {t("currency")}
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Feedback Toast */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#111827] px-5 py-2.5 text-xs font-bold text-white shadow-xl sm:bottom-6"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white">
              <Check className="h-3.5 w-3.5" />
            </span>
            <span>{toastMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Product Modal */}
      <AnimatePresence>
        {modalProduct && (
          <ProductModal
            product={modalProduct}
            onClose={() => setModalProduct(null)}
            onAddToCart={handleAddToCart}
          />
        )}
      </AnimatePresence>

      {/* Cart Drawer */}
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={(uid) =>
          setCart((prev) => prev.filter((it) => it.uid !== uid))
        }
        onClearCart={() => setCart([])}
        branches={branches}
        selectedBranchId={selectedBranchId}
        onSelectBranch={setSelectedBranchId}
        deliveryZones={deliveryZones}
        settings={settings}
        preAppliedCouponCode={preAppliedCoupon}
      />

      {/* Menu Sheet Lightbox */}
      <AnimatePresence>
        {lightboxSheet && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            onClick={() => setLightboxSheet(null)}
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 28 }}
              className="relative max-h-[92vh] max-w-2xl overflow-auto rounded-2xl bg-neutral-900 p-2"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setLightboxSheet(null)}
                className="absolute top-3 left-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#E42E1B] text-white shadow"
              >
                <X className="h-5 w-5" />
              </button>
              <img
                src={lightboxSheet.src}
                alt={lightboxSheet.title}
                className="w-full rounded-xl"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
