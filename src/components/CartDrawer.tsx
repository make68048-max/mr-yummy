"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bike,
  CheckCircle2,
  Loader2,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Store,
  Tag,
  Trash2,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import type { Branch, DeliveryZone, OrderType, SiteSettings } from "@/lib/types";
import type { CartEntry } from "./ProductModal";

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartEntry[];
  onUpdateQty: (uid: string, delta: number) => void;
  onRemoveItem: (uid: string) => void;
  onClearCart: () => void;
  branches: Branch[];
  selectedBranchId: number;
  onSelectBranch: (id: number) => void;
  deliveryZones: DeliveryZone[];
  settings: SiteSettings;
  preAppliedCouponCode?: string;
}

export function CartDrawer({
  open,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  branches,
  selectedBranchId,
  onSelectBranch,
  deliveryZones,
  settings,
  preAppliedCouponCode,
}: CartDrawerProps) {
  const router = useRouter();
  const { t, pickText, dir } = useTranslation();
  const [orderType, setOrderType] = useState<OrderType>("delivery");
  const [zoneId, setZoneId] = useState<number>(deliveryZones[0]?.id || 1);
  const [tableNumber, setTableNumber] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [notes, setNotes] = useState("");

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    description_ar: string;
    discountAmount: number;
    effectiveDeliveryFee: number;
  } | null>(null);
  const [couponError, setCouponError] = useState("");
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const subtotal = items.reduce((s, it) => s + it.unitTotal * it.quantity, 0);
  const selectedZone = deliveryZones.find((z) => z.id === zoneId);
  const rawDeliveryFee =
    orderType === "delivery" ? (selectedZone ? selectedZone.fee : 0) : 0;

  const discountAmount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const deliveryFee = appliedCoupon
    ? appliedCoupon.effectiveDeliveryFee
    : rawDeliveryFee;
  const grandTotal = Math.max(0, subtotal - discountAmount + deliveryFee);

  const activeBranch =
    branches.find((b) => b.id === selectedBranchId) || branches[0];

  const handleValidateCoupon = async (codeOverride?: string) => {
    const codeToTest = (codeOverride ?? couponInput).trim();
    if (!codeToTest) return;
    setCheckingCoupon(true);
    setCouponError("");
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: codeToTest,
          subtotal,
          deliveryFee: rawDeliveryFee,
          branchId: selectedBranchId,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) {
        setAppliedCoupon(null);
        setCouponError(data.error || "Invalid coupon");
      } else {
        setAppliedCoupon({
          code: data.code,
          description_ar: data.description_ar,
          discountAmount: data.discountAmount,
          effectiveDeliveryFee: data.effectiveDeliveryFee,
        });
        setCouponInput(data.code);
      }
    } catch {
      setCouponError("Error");
    } finally {
      setCheckingCoupon(false);
    }
  };

  useEffect(() => {
    if (preAppliedCouponCode && preAppliedCouponCode !== couponInput) {
      setCouponInput(preAppliedCouponCode);
      if (subtotal > 0) {
        void handleValidateCoupon(preAppliedCouponCode);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preAppliedCouponCode]);

  useEffect(() => {
    if (appliedCoupon && subtotal > 0) {
      void handleValidateCoupon(appliedCoupon.code);
    } else if (subtotal === 0 && appliedCoupon) {
      setAppliedCoupon(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subtotal, orderType, zoneId, selectedBranchId]);

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!items.length) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branchId: selectedBranchId,
          orderType,
          tableNumber,
          deliveryZoneId: orderType === "delivery" ? zoneId : null,
          customerName,
          customerPhone,
          customerAddress,
          notes,
          couponCode: appliedCoupon?.code || undefined,
          items: items.map((it) => ({
            productId: it.product.id,
            variantId: it.variant?.id || null,
            addonIds: it.addons.map((a) => a.id),
            quantity: it.quantity,
            notes: it.notes,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || "Failed to place order");
        return;
      }
      onClearCart();
      onClose();
      router.push(`/track/${data.order.tracking_code}`);
    } catch {
      setSubmitError("Connection error");
    } finally {
      setSubmitting(false);
    }
  };

  const slideOffset = dir === "rtl" ? "-100%" : "100%";

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
          onClick={onClose}
        >
          <motion.div
            initial={{ x: slideOffset }}
            animate={{ x: 0 }}
            exit={{ x: slideOffset }}
            transition={{ type: "spring", stiffness: 360, damping: 34 }}
            className="flex h-full w-full max-w-lg flex-col bg-[#F7F7F8] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-neutral-200 bg-white px-5 py-4">
              <div className="flex items-center gap-3">
                <img
                  src="/images/logo.png"
                  alt="Mr. Yummy"
                  className="h-11 w-11 rounded-full bg-white object-cover shadow-sm ring-2 ring-[#E42E1B]/20"
                />
                <div>
                  <h2 className="font-display text-lg font-bold text-[#111827]">
                    {t("yourCart")}
                  </h2>
                  <p className="text-xs font-medium text-neutral-500">
                    {items.reduce((s, i) => s + i.quantity, 0)}{" "}
                    {t("selectedItems")}
                  </p>
                </div>
              </div>
              <motion.button
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-100 text-neutral-600 transition hover:bg-neutral-200"
              >
                <X className="h-5 w-5" />
              </motion.button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {settings.accepting_orders !== "1" && (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm font-semibold text-[#C22212]">
                  {settings.pause_message}
                </div>
              )}

              {items.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <motion.div
                    initial={{ scale: 0.85, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-white shadow-sm"
                  >
                    <ShoppingBag className="h-9 w-9 text-[#E42E1B]" />
                  </motion.div>
                  <h3 className="font-display text-lg font-bold text-[#111827]">
                    {t("emptyCartTitle")}
                  </h3>
                  <p className="mt-1 text-sm text-neutral-500">
                    {t("emptyCartSub")}
                  </p>
                </div>
              ) : (
                <>
                  {/* Cart Items */}
                  <div className="space-y-2.5">
                    <AnimatePresence initial={false}>
                      {items.map((item) => (
                        <motion.div
                          key={item.uid}
                          layout
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: 30 }}
                          className="flex gap-3 rounded-2xl border border-neutral-200/80 bg-white p-3 shadow-xs"
                        >
                          <img
                            src={item.product.image_url || "/images/logo.png"}
                            alt={pickText(
                              item.product.name_ar,
                              item.product.name_fr
                            )}
                            className="h-16 w-16 shrink-0 rounded-xl object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="font-display truncate text-sm font-bold text-[#111827]">
                                {pickText(
                                  item.product.name_ar,
                                  item.product.name_fr
                                )}
                              </h4>
                              <button
                                type="button"
                                onClick={() => onRemoveItem(item.uid)}
                                className="text-neutral-400 transition hover:text-[#E42E1B]"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                            {item.variant && (
                              <p className="text-xs font-semibold text-[#E42E1B]">
                                {pickText(
                                  item.variant.label_ar,
                                  item.variant.label_fr
                                )}
                              </p>
                            )}
                            {item.addons.length > 0 && (
                              <p className="mt-0.5 text-xs text-neutral-500">
                                +{" "}
                                {item.addons
                                  .map((a) => pickText(a.name_ar, a.name_fr))
                                  .join(", ")}
                              </p>
                            )}
                            {item.notes && (
                              <p className="mt-0.5 text-xs italic text-neutral-400">
                                {item.notes}
                              </p>
                            )}
                            <div className="mt-2 flex items-center justify-between">
                              <div className="flex items-center gap-1.5 rounded-full border border-neutral-200 bg-[#F7F7F8] px-1.5 py-0.5">
                                <button
                                  type="button"
                                  onClick={() => onUpdateQty(item.uid, -1)}
                                  className="p-1 text-neutral-600 hover:text-[#E42E1B]"
                                >
                                  <Minus className="h-3.5 w-3.5" />
                                </button>
                                <span className="tabular-nums min-w-[1.25rem] text-center text-xs font-bold">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onUpdateQty(item.uid, 1)}
                                  className="p-1 text-neutral-600 hover:text-[#E42E1B]"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                              </div>
                              <span className="tabular-nums text-sm font-bold text-[#111827]">
                                {item.unitTotal * item.quantity}{" "}
                                {t("currency")}
                              </span>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>

                  {/* Coupon Box */}
                  <div className="rounded-2xl border border-dashed border-[#E42E1B]/40 bg-white p-3.5">
                    <label className="font-display mb-2 flex items-center gap-1.5 text-xs font-bold text-[#111827]">
                      <Tag className="h-4 w-4 text-[#E42E1B]" />
                      {t("haveCoupon")}
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) =>
                          setCouponInput(e.target.value.toUpperCase())
                        }
                        placeholder={t("couponPlaceholder")}
                        className="font-brand flex-1 rounded-xl border border-neutral-200 bg-[#F7F7F8] px-3 py-2 text-sm font-bold uppercase outline-none focus:border-[#E42E1B] focus:bg-white"
                      />
                      <motion.button
                        whileTap={{ scale: 0.96 }}
                        type="button"
                        disabled={checkingCoupon}
                        onClick={() => handleValidateCoupon()}
                        className="yummy-btn-dark rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-50"
                      >
                        {checkingCoupon ? "..." : t("apply")}
                      </motion.button>
                    </div>
                    {couponError && (
                      <p className="mt-1.5 text-xs font-semibold text-red-600">
                        {couponError}
                      </p>
                    )}
                    {appliedCoupon && (
                      <div className="mt-2 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          {t("couponAppliedPrefix")} {appliedCoupon.code}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setAppliedCoupon(null);
                            setCouponInput("");
                          }}
                          className="text-emerald-700 underline"
                        >
                          {t("remove")}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Checkout Form */}
                  <form
                    id="checkout-form"
                    onSubmit={handleSubmitOrder}
                    className="space-y-4 rounded-2xl border border-neutral-200/80 bg-white p-4"
                  >
                    <div>
                      <label className="font-display mb-1.5 block text-xs font-bold text-[#111827]">
                        {t("chooseBranch")}
                      </label>
                      <select
                        value={selectedBranchId}
                        onChange={(e) =>
                          onSelectBranch(Number(e.target.value))
                        }
                        className="w-full rounded-xl border border-neutral-200 bg-[#F7F7F8] px-3 py-2.5 text-sm font-semibold outline-none focus:border-[#E42E1B]"
                      >
                        {branches.map((b) => (
                          <option
                            key={b.id}
                            value={b.id}
                            disabled={!b.is_open}
                          >
                            {pickText(b.name_ar, b.name_fr)}{" "}
                            {!b.is_open ? `(${t("closed")})` : ""}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="font-display mb-1.5 block text-xs font-bold text-[#111827]">
                        {t("orderMethod")}
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        <motion.button
                          whileTap={{ scale: 0.96 }}
                          type="button"
                          disabled={
                            activeBranch && !activeBranch.delivery_enabled
                          }
                          onClick={() => setOrderType("delivery")}
                          className={`flex flex-col items-center gap-1 rounded-xl border py-2.5 text-xs font-bold transition ${
                            orderType === "delivery"
                              ? "border-[#E42E1B] bg-[#FFF1EF] text-[#E42E1B]"
                              : "border-neutral-200 bg-white text-neutral-600"
                          }`}
                        >
                          <Bike className="h-4 w-4" />
                          {t("delivery")}
                        </motion.button>
                        <motion.button
                          whileTap={{ scale: 0.96 }}
                          type="button"
                          disabled={
                            activeBranch && !activeBranch.pickup_enabled
                          }
                          onClick={() => setOrderType("pickup")}
                          className={`flex flex-col items-center gap-1 rounded-xl border py-2.5 text-xs font-bold transition ${
                            orderType === "pickup"
                              ? "border-[#E42E1B] bg-[#FFF1EF] text-[#E42E1B]"
                              : "border-neutral-200 bg-white text-neutral-600"
                          }`}
                        >
                          <Store className="h-4 w-4" />
                          {t("pickup")}
                        </motion.button>
                        <motion.button
                          whileTap={{ scale: 0.96 }}
                          type="button"
                          disabled={
                            activeBranch && !activeBranch.dine_in_enabled
                          }
                          onClick={() => setOrderType("dine_in")}
                          className={`flex flex-col items-center gap-1 rounded-xl border py-2.5 text-xs font-bold transition ${
                            orderType === "dine_in"
                              ? "border-[#E42E1B] bg-[#FFF1EF] text-[#E42E1B]"
                              : "border-neutral-200 bg-white text-neutral-600"
                          }`}
                        >
                          <UtensilsCrossed className="h-4 w-4" />
                          {t("dineIn")}
                        </motion.button>
                      </div>
                    </div>

                    {orderType === "delivery" && (
                      <>
                        <div>
                          <label className="font-display mb-1.5 block text-xs font-bold text-[#111827]">
                            {t("deliveryZone")}
                          </label>
                          <select
                            value={zoneId}
                            onChange={(e) => setZoneId(Number(e.target.value))}
                            className="w-full rounded-xl border border-neutral-200 bg-[#F7F7F8] px-3 py-2.5 text-sm font-semibold outline-none focus:border-[#E42E1B]"
                          >
                            {deliveryZones.map((z) => (
                              <option key={z.id} value={z.id}>
                                {z.name_ar} — {z.fee} {t("currency")} (~
                                {z.estimated_minutes} {t("minutesShort")})
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="font-display mb-1.5 flex items-center gap-1 text-xs font-bold text-[#111827]">
                            <MapPin className="h-3.5 w-3.5 text-[#E42E1B]" />
                            {t("detailedAddress")} *
                          </label>
                          <input
                            required
                            type="text"
                            value={customerAddress}
                            onChange={(e) => setCustomerAddress(e.target.value)}
                            placeholder={t("addressPlaceholder")}
                            className="w-full rounded-xl border border-neutral-200 bg-[#F7F7F8] px-3.5 py-2.5 text-sm outline-none focus:border-[#E42E1B] focus:bg-white"
                          />
                        </div>
                      </>
                    )}

                    {orderType === "dine_in" && (
                      <div>
                        <label className="font-display mb-1.5 block text-xs font-bold text-[#111827]">
                          {t("tableNumber")}
                        </label>
                        <input
                          type="text"
                          value={tableNumber}
                          onChange={(e) => setTableNumber(e.target.value)}
                          placeholder={t("tablePlaceholder")}
                          className="w-full rounded-xl border border-neutral-200 bg-[#F7F7F8] px-3.5 py-2.5 text-sm outline-none focus:border-[#E42E1B] focus:bg-white"
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="font-display mb-1 block text-xs font-bold text-[#111827]">
                          {t("fullName")} *
                        </label>
                        <input
                          required
                          type="text"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder={t("yourName")}
                          className="w-full rounded-xl border border-neutral-200 bg-[#F7F7F8] px-3.5 py-2.5 text-sm outline-none focus:border-[#E42E1B] focus:bg-white"
                        />
                      </div>
                      <div>
                        <label className="font-display mb-1 block text-xs font-bold text-[#111827]">
                          {t("phoneNumber")} *
                        </label>
                        <input
                          required
                          type="tel"
                          dir="ltr"
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          placeholder="06XXXXXXXX"
                          className="w-full rounded-xl border border-neutral-200 bg-[#F7F7F8] px-3.5 py-2.5 text-left text-sm outline-none focus:border-[#E42E1B] focus:bg-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="font-display mb-1 block text-xs font-bold text-[#111827]">
                        {t("extraNotes")}
                      </label>
                      <textarea
                        rows={2}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder={t("extraNotesPlaceholder")}
                        className="w-full rounded-xl border border-neutral-200 bg-[#F7F7F8] px-3.5 py-2 text-sm outline-none focus:border-[#E42E1B] focus:bg-white"
                      />
                    </div>

                    {submitError && (
                      <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-600">
                        {submitError}
                      </p>
                    )}
                  </form>
                </>
              )}
            </div>

            {items.length > 0 && (
              <div className="border-t border-neutral-200 bg-white p-4 space-y-3">
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between text-neutral-500">
                    <span>{t("subtotal")}</span>
                    <span className="tabular-nums font-semibold text-[#111827]">
                      {subtotal} {t("currency")}
                    </span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between font-semibold text-emerald-600">
                      <span>
                        {t("couponDiscount")} ({appliedCoupon?.code})
                      </span>
                      <span className="tabular-nums">
                        -{discountAmount} {t("currency")}
                      </span>
                    </div>
                  )}
                  {orderType === "delivery" && (
                    <div className="flex justify-between text-neutral-500">
                      <span>{t("deliveryFee")}</span>
                      <span className="tabular-nums font-semibold text-[#111827]">
                        {deliveryFee === 0
                          ? t("free")
                          : `${deliveryFee} ${t("currency")}`}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-neutral-100 pt-2 text-base font-bold text-[#111827]">
                    <span>{t("totalCod")}</span>
                    <span className="tabular-nums text-lg font-extrabold text-[#E42E1B]">
                      {grandTotal} {t("currency")}
                    </span>
                  </div>
                </div>

                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  form="checkout-form"
                  disabled={submitting || settings.accepting_orders !== "1"}
                  className="yummy-btn-primary flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      {t("submittingOrder")}
                    </>
                  ) : (
                    <>
                      {t("confirmOrder")} ({grandTotal} {t("currency")})
                    </>
                  )}
                </motion.button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
