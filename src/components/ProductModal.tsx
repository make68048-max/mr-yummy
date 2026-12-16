"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Check, Minus, Plus, Sparkles, X } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import type { Product, ProductAddon, ProductVariant } from "@/lib/types";

export interface CartEntry {
  uid: string;
  product: Product;
  variant: ProductVariant | null;
  addons: ProductAddon[];
  quantity: number;
  notes: string;
  unitTotal: number;
}

interface ProductModalProps {
  product: Product;
  onClose: () => void;
  onAddToCart: (entry: CartEntry) => void;
}

export function ProductModal({
  product,
  onClose,
  onAddToCart,
}: ProductModalProps) {
  const { t, pickText, dir } = useTranslation();
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    product.variants.length > 0 ? product.variants[0].id : null
  );
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");

  const hasProductDiscount =
    product.discount_price !== null &&
    product.discount_price < product.base_price &&
    product.base_price > 0;

  const selectedVariant = useMemo(
    () => product.variants.find((v) => v.id === selectedVariantId) || null,
    [product.variants, selectedVariantId]
  );

  const unitBasePrice = useMemo(() => {
    const raw = selectedVariant ? selectedVariant.price : product.base_price;
    if (hasProductDiscount && product.discount_price !== null) {
      if (selectedVariant) {
        return Math.round(raw * (product.discount_price / product.base_price));
      }
      return product.discount_price;
    }
    return raw;
  }, [selectedVariant, product, hasProductDiscount]);

  const selectedAddons = useMemo(
    () => product.addons.filter((a) => selectedAddonIds.includes(a.id)),
    [product.addons, selectedAddonIds]
  );

  const addonsSum = selectedAddons.reduce((acc, a) => acc + a.price, 0);
  const unitTotal = unitBasePrice + addonsSum;
  const lineTotal = unitTotal * quantity;

  const toggleAddon = (id: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleConfirm = () => {
    const uid = `${product.id}-${selectedVariant?.id || "base"}-${[...selectedAddonIds].sort().join(",")}-${notes.trim()}`;
    onAddToCart({
      uid,
      product,
      variant: selectedVariant,
      addons: selectedAddons,
      quantity,
      notes: notes.trim(),
      unitTotal,
    });
    onClose();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 30, scale: 0.96 }}
        transition={{ type: "spring", stiffness: 360, damping: 30 }}
        className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <motion.button
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.92 }}
          type="button"
          onClick={onClose}
          aria-label="Close"
          className={`absolute top-3.5 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-[#111827] shadow-md backdrop-blur transition hover:bg-neutral-100 ${
            dir === "rtl" ? "left-3.5" : "right-3.5"
          }`}
        >
          <X className="h-5 w-5" />
        </motion.button>

        <div className="relative h-60 w-full overflow-hidden bg-neutral-900">
          <motion.img
            initial={{ scale: 1.08 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.5 }}
            src={product.image_url || "/images/logo.png"}
            alt={pickText(product.name_ar, product.name_fr)}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
          <div
            className={`absolute bottom-4 text-white ${
              dir === "rtl" ? "right-5 left-14" : "left-5 right-14"
            }`}
          >
            {product.badge_text && (
              <span className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-[#E42E1B] px-3 py-0.5 text-[11px] font-bold text-white shadow">
                <Sparkles className="h-3 w-3" />
                {product.badge_text}
              </span>
            )}
            <h3 className="font-display text-xl font-bold sm:text-2xl">
              {pickText(product.name_ar, product.name_fr)}
            </h3>
            <p className="font-brand text-xs font-medium text-white/75">
              {product.name_fr}
            </p>
          </div>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          {product.description_ar && (
            <p className="rounded-2xl bg-[#F7F7F8] p-3.5 text-sm leading-relaxed text-neutral-600">
              {product.description_ar}
            </p>
          )}

          {product.variants.length > 0 && (
            <div>
              <h4 className="font-display mb-2.5 text-sm font-bold text-[#111827]">
                {t("chooseSize")}
              </h4>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {product.variants.map((v) => {
                  const active = v.id === selectedVariant?.id;
                  const vPrice =
                    hasProductDiscount && product.discount_price !== null
                      ? Math.round(
                          v.price * (product.discount_price / product.base_price)
                        )
                      : v.price;
                  return (
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`flex flex-col items-center justify-center rounded-2xl border px-3 py-2.5 text-center transition ${
                        active
                          ? "border-[#E42E1B] bg-[#FFF1EF] text-[#111827] ring-1 ring-[#E42E1B] shadow-xs"
                          : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300"
                      }`}
                    >
                      <span className="text-sm font-semibold">
                        {pickText(v.label_ar, v.label_fr)}
                      </span>
                      <span className="tabular-nums mt-0.5 text-xs font-bold text-[#E42E1B]">
                        {vPrice} {t("currency")}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          )}

          {product.addons.length > 0 && (
            <div>
              <h4 className="font-display mb-2.5 text-sm font-bold text-[#111827]">
                {t("optionalAddons")}
              </h4>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {product.addons.map((addon) => {
                  const checked = selectedAddonIds.includes(addon.id);
                  return (
                    <motion.button
                      whileTap={{ scale: 0.98 }}
                      key={addon.id}
                      type="button"
                      onClick={() => toggleAddon(addon.id)}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-start transition ${
                        checked
                          ? "border-[#E42E1B] bg-[#FFF1EF]"
                          : "border-neutral-200 bg-white hover:border-neutral-300"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-md border transition ${
                            checked
                              ? "border-[#E42E1B] bg-[#E42E1B] text-white"
                              : "border-neutral-300 bg-white"
                          }`}
                        >
                          {checked && <Check className="h-3.5 w-3.5" />}
                        </span>
                        <span className="text-xs font-semibold text-[#111827]">
                          {pickText(addon.name_ar, addon.name_fr)}
                        </span>
                      </div>
                      <span className="tabular-nums text-xs font-bold text-[#E42E1B]">
                        +{addon.price} {t("currency")}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label className="font-display mb-1.5 block text-sm font-bold text-[#111827]">
              {t("kitchenNotes")}
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t("kitchenNotesPlaceholder")}
              className="w-full rounded-xl border border-neutral-200 bg-[#F7F7F8] px-3.5 py-2.5 text-sm outline-none transition focus:border-[#E42E1B] focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-4">
            <div className="flex items-center gap-2 rounded-full border border-neutral-200 bg-[#F7F7F8] p-1">
              <motion.button
                whileTap={{ scale: 0.88 }}
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#111827] shadow-xs transition hover:bg-neutral-100"
              >
                <Minus className="h-4 w-4" />
              </motion.button>
              <motion.span
                key={quantity}
                initial={{ scale: 1.25 }}
                animate={{ scale: 1 }}
                className="tabular-nums min-w-[2rem] text-center text-base font-bold"
              >
                {quantity}
              </motion.span>
              <motion.button
                whileTap={{ scale: 0.88 }}
                type="button"
                onClick={() => setQuantity((q) => Math.min(25, q + 1))}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#111827] shadow-xs transition hover:bg-neutral-100"
              >
                <Plus className="h-4 w-4" />
              </motion.button>
            </div>

            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={handleConfirm}
              className="yummy-btn-primary flex flex-1 items-center justify-between rounded-full px-6 py-3.5 text-sm font-bold"
            >
              <span>{t("addToCartBtn")}</span>
              <span className="tabular-nums rounded-full bg-white/20 px-3 py-0.5 text-sm font-extrabold">
                {lineTotal} {t("currency")}
              </span>
            </motion.button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
