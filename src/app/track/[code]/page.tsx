"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Bike,
  CheckCircle2,
  ChefHat,
  Clock,
  PackageCheck,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useTranslation } from "@/lib/i18n";
import type { Order, OrderStatus } from "@/lib/types";

function getStepIndex(status: OrderStatus): number {
  if (status === "pending") return 0;
  if (status === "preparing") return 1;
  if (status === "ready" || status === "delivering") return 2;
  if (status === "completed") return 3;
  return -1;
}

export default function OrderTrackingPage() {
  const params = useParams<{ code: string }>();
  const code = params.code;
  const { t, pickText, dir } = useTranslation();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const STEPS: { key: OrderStatus; label: string; icon: React.ReactNode }[] = [
    { key: "pending", label: t("stepPending"), icon: <Clock className="h-5 w-5" /> },
    {
      key: "preparing",
      label: t("stepPreparing"),
      icon: <ChefHat className="h-5 w-5" />,
    },
    { key: "ready", label: t("stepReady"), icon: <Bike className="h-5 w-5" /> },
    {
      key: "completed",
      label: t("stepCompleted"),
      icon: <PackageCheck className="h-5 w-5" />,
    },
  ];

  const loadOrder = useCallback(async () => {
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(code)}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Order not found");
      } else {
        setOrder(data.order);
        setError("");
      }
    } catch {
      setError("Failed to refresh order");
    } finally {
      setLoading(false);
    }
  }, [code]);

  useEffect(() => {
    void loadOrder();
    const timer = setInterval(() => void loadOrder(), 10000);
    return () => clearInterval(timer);
  }, [loadOrder]);

  const currentIdx = order ? getStepIndex(order.status) : -1;

  return (
    <div className="min-h-screen bg-[#F7F7F8] px-4 py-8 text-[#111827]">
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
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
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <motion.button
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={() => void loadOrder()}
              className="yummy-btn-secondary inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {t("refresh")}
            </motion.button>
          </div>
        </div>

        {loading ? (
          <div className="yummy-card rounded-3xl p-10 text-center font-bold text-neutral-500">
            {t("loadingOrder")}
          </div>
        ) : error || !order ? (
          <div className="yummy-card rounded-3xl p-8 text-center">
            <XCircle className="mx-auto mb-3 h-12 w-12 text-[#E42E1B]" />
            <h1 className="font-display text-xl font-bold">{error}</h1>
            <Link
              href="/track"
              className="yummy-btn-dark mt-4 inline-block rounded-full px-5 py-2 text-xs font-bold"
            >
              {t("searchAnotherCode")}
            </Link>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="yummy-card overflow-hidden rounded-3xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 bg-[#111827] p-6 text-white">
              <div className="flex items-center gap-3.5">
                <img
                  src="/images/logo.png"
                  alt="Mr. Yummy"
                  className="h-14 w-14 rounded-full bg-white p-0.5 object-cover ring-2 ring-white/25"
                />
                <div>
                  <p className="text-xs text-neutral-400">
                    {t("trackingCodeLabel")}
                  </p>
                  <h1 className="font-brand text-2xl font-extrabold text-white">
                    {order.tracking_code}
                  </h1>
                </div>
              </div>
              <div className="text-end">
                <span className="inline-block rounded-full bg-[#E42E1B] px-3.5 py-1 text-xs font-bold">
                  {order.order_type === "delivery"
                    ? t("delivery")
                    : order.order_type === "pickup"
                      ? t("pickup")
                      : t("dineIn")}
                </span>
                <p className="mt-1.5 text-xs text-neutral-300">
                  {order.branch_name}
                </p>
              </div>
            </div>

            <div className="space-y-6 p-6">
              {order.status === "cancelled" ? (
                <div className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-800">
                  <XCircle className="h-6 w-6 shrink-0" />
                  <div>
                    <p className="font-display font-bold">
                      {t("orderCancelledTitle")}
                    </p>
                    <p className="text-xs">{t("orderCancelledSub")}</p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {STEPS.map((st, idx) => {
                    const done = currentIdx >= idx;
                    const active = currentIdx === idx;
                    return (
                      <motion.div
                        key={st.key}
                        initial={{ opacity: 0, scale: 0.94 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: idx * 0.08 }}
                        className={`flex flex-col items-center rounded-2xl border p-3.5 text-center transition ${
                          active
                            ? "border-[#E42E1B] bg-[#FFF1EF] shadow-xs"
                            : done
                              ? "border-emerald-200 bg-emerald-50"
                              : "border-neutral-200 bg-neutral-50 opacity-55"
                        }`}
                      >
                        <div
                          className={`mb-2 flex h-10 w-10 items-center justify-center rounded-full ${
                            active
                              ? "animate-pulse bg-[#E42E1B] text-white"
                              : done
                                ? "bg-emerald-500 text-white"
                                : "bg-neutral-200 text-neutral-500"
                          }`}
                        >
                          {done && !active ? (
                            <CheckCircle2 className="h-5 w-5" />
                          ) : (
                            st.icon
                          )}
                        </div>
                        <span className="text-xs font-bold">{st.label}</span>
                      </motion.div>
                    );
                  })}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 rounded-2xl bg-[#F7F7F8] p-4 text-xs sm:grid-cols-2">
                <div>
                  <span className="text-neutral-500">{t("customerLabel")} </span>
                  <span className="font-bold">{order.customer_name}</span>
                </div>
                <div>
                  <span className="text-neutral-500">{t("phoneLabel")} </span>
                  <span className="tabular-nums font-bold" dir="ltr">
                    {order.customer_phone}
                  </span>
                </div>
                {order.delivery_zone_name && (
                  <div>
                    <span className="text-neutral-500">{t("zoneLabel")} </span>
                    <span className="font-bold">
                      {order.delivery_zone_name}
                    </span>
                  </div>
                )}
                {order.customer_address && (
                  <div>
                    <span className="text-neutral-500">
                      {t("addressLabel")}{" "}
                    </span>
                    <span className="font-bold">{order.customer_address}</span>
                  </div>
                )}
                {order.notes && (
                  <div className="sm:col-span-2">
                    <span className="text-neutral-500">{t("notesLabel")} </span>
                    <span className="font-semibold">{order.notes}</span>
                  </div>
                )}
              </div>

              <div>
                <h2 className="font-display mb-3 text-base font-bold">
                  {t("orderDetails")}
                </h2>
                <div className="space-y-2">
                  {order.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-start justify-between rounded-2xl border border-neutral-100 bg-neutral-50/50 p-3 text-sm"
                    >
                      <div>
                        <p className="font-bold">
                          {item.quantity} ×{" "}
                          {pickText(item.name_ar, item.name_fr)}
                        </p>
                        {item.variantLabel && (
                          <p className="text-xs font-semibold text-[#E42E1B]">
                            {item.variantLabel}
                          </p>
                        )}
                        {item.addons.length > 0 && (
                          <p className="text-xs text-neutral-500">
                            +{" "}
                            {item.addons
                              .map((a) => pickText(a.name_ar, a.name_fr))
                              .join(", ")}
                          </p>
                        )}
                        {item.notes && (
                          <p className="text-xs italic text-neutral-400">
                            {item.notes}
                          </p>
                        )}
                      </div>
                      <span className="tabular-nums font-bold">
                        {item.lineTotal} {t("currency")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5 border-t border-neutral-100 pt-4 text-sm">
                <div className="flex justify-between text-neutral-500">
                  <span>{t("subtotal")}</span>
                  <span className="tabular-nums font-semibold text-[#111827]">
                    {order.subtotal} {t("currency")}
                  </span>
                </div>
                {order.discount_amount > 0 && (
                  <div className="flex justify-between font-semibold text-emerald-600">
                    <span>
                      {t("couponDiscount")} ({order.coupon_code})
                    </span>
                    <span className="tabular-nums">
                      -{order.discount_amount} {t("currency")}
                    </span>
                  </div>
                )}
                {order.delivery_fee > 0 && (
                  <div className="flex justify-between text-neutral-500">
                    <span>{t("deliveryFee")}</span>
                    <span className="tabular-nums font-semibold text-[#111827]">
                      {order.delivery_fee} {t("currency")}
                    </span>
                  </div>
                )}
                <div className="flex justify-between pt-2 text-lg font-extrabold text-[#111827]">
                  <span>{t("totalLabel")}</span>
                  <span className="tabular-nums text-[#E42E1B]">
                    {order.total} {t("currency")}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
