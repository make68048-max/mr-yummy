"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ClipboardList,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  LayoutGrid,
  LogOut,
  MapPin,
  Megaphone,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  UtensilsCrossed,
} from "lucide-react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useTranslation } from "@/lib/i18n";
import type {
  Banner,
  Branch,
  Category,
  Coupon,
  DeliveryZone,
  Order,
  OrderStatus,
  Product,
  Promotion,
  SiteSettings,
} from "@/lib/types";
import { ProductEditorModal } from "./ProductEditorModal";

interface AdminDataPayload {
  settings: SiteSettings;
  branches: Branch[];
  categories: Category[];
  products: Product[];
  promotions: Promotion[];
  coupons: Coupon[];
  banners: Banner[];
  deliveryZones: DeliveryZone[];
  orders: Order[];
}

interface AdminDashboardProps {
  initialData: AdminDataPayload;
  adminName: string;
}

type TabKey =
  | "orders"
  | "products"
  | "promotions"
  | "coupons"
  | "appearance"
  | "branches";

const STATUS_LABELS: Record<OrderStatus, { label: string; color: string }> = {
  pending: { label: "جديد", color: "bg-amber-100 text-amber-800 border-amber-300" },
  preparing: { label: "قيد التحضير", color: "bg-blue-100 text-blue-800 border-blue-300" },
  ready: { label: "جاهز", color: "bg-purple-100 text-purple-800 border-purple-300" },
  delivering: { label: "في التوصيل", color: "bg-indigo-100 text-indigo-800 border-indigo-300" },
  completed: { label: "مكتمل", color: "bg-emerald-100 text-emerald-800 border-emerald-300" },
  cancelled: { label: "ملغى", color: "bg-red-100 text-red-800 border-red-300" },
};

export function AdminDashboard({
  initialData,
  adminName,
}: AdminDashboardProps) {
  const router = useRouter();
  const { t, pickText } = useTranslation();
  const [data, setData] = useState<AdminDataPayload>(initialData);
  const [activeTab, setActiveTab] = useState<TabKey>("orders");
  const [toast, setToast] = useState<string>("");
  const [refreshing, setRefreshing] = useState(false);

  // Filters
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>("all");
  const [orderBranchFilter, setOrderBranchFilter] = useState<string>("all");
  const [productCatFilter, setProductCatFilter] = useState<string>("all");
  const [productSearch, setProductSearch] = useState("");
  const [editingProduct, setEditingProduct] = useState<Product | null | undefined>(
    undefined
  );
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [editingPromoId, setEditingPromoId] = useState<number | null>(null);
  const [editingCouponId, setEditingCouponId] = useState<number | null>(null);
  const [editingBannerId, setEditingBannerId] = useState<number | null>(null);
  const [editingBranch, setEditingBranch] = useState<{
    id: number;
    name_ar: string;
    address_ar: string;
    weekday_hours: string;
    friday_hours: string;
    phonesText: string;
    maps_url: string;
  } | null>(null);
  const [editingZone, setEditingZone] = useState<DeliveryZone | null>(null);

  // Forms
  const [newCatName, setNewCatName] = useState("");
  const [newCatNameFr, setNewCatNameFr] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");
  const [newCatImage, setNewCatImage] = useState("/images/food/broasted-chicken.jpg");

  const [promoForm, setPromoForm] = useState({
    title_ar: "",
    subtitle_ar: "",
    badge_text: "عرض جديد",
    promo_type: "percentage" as "percentage" | "fixed" | "bundle",
    discount_value: 15,
    bundle_price: "",
    target_category_id: "",
    image_url: "/images/food/broasted-chicken.jpg",
  });

  const [couponForm, setCouponForm] = useState({
    code: "",
    description_ar: "",
    discount_type: "percentage" as "percentage" | "fixed" | "free_delivery",
    discount_value: 10,
    min_order_amount: 1000,
    max_discount_amount: "",
    usage_limit: "",
    branch_id: "",
  });

  const [bannerForm, setBannerForm] = useState({
    title_ar: "",
    subtitle_ar: "",
    cta_text_ar: "اطلب الآن",
    cta_link: "#menu",
    badge_text: "جديد",
    theme_style: "crimson" as "crimson" | "obsidian" | "gold",
    image_url: "/images/food/hero-feast.jpg",
  });

  const [zoneForm, setZoneForm] = useState({
    name_ar: "",
    fee: 200,
    estimated_minutes: 30,
  });

  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(
    initialData.settings
  );

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const reloadAll = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.status === 401) {
        router.refresh();
        return;
      }
      if (res.ok) {
        const next = (await res.json()) as AdminDataPayload;
        setData(next);
        setSettingsDraft(next.settings);
      }
    } finally {
      setRefreshing(false);
    }
  }, [router]);

  useEffect(() => {
    const t = setInterval(() => {
      if (activeTab === "orders") void reloadAll();
    }, 12000);
    return () => clearInterval(t);
  }, [activeTab, reloadAll]);

  const handleLogout = async () => {
    await fetch("/api/admin/session", { method: "DELETE" });
    router.refresh();
  };

  const broadcastSync = () => {
    try {
      if (typeof BroadcastChannel !== "undefined") {
        const bc = new BroadcastChannel("mr_yummy_sync");
        bc.postMessage({ ts: Date.now() });
        bc.close();
      }
    } catch {
      // ignore
    }
  };

  const apiMutate = async (
    url: string,
    method: string,
    body?: unknown,
    successMsg?: string
  ) => {
    const res = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || "حدث خطأ أثناء التنفيذ");
      return false;
    }
    if (successMsg) showToast(successMsg);
    broadcastSync();
    await reloadAll();
    return true;
  };

  const handleFileUpload = async (
    file: File,
    onDone: (url: string) => void
  ) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const d = await res.json();
    if (res.ok && d.url) {
      onDone(d.url);
      showToast("تم رفع الصورة بنجاح");
    } else {
      showToast(d.error || "فشل رفع الصورة");
    }
  };

  // KPI calculations
  const totalSales = useMemo(
    () =>
      data.orders
        .filter((o) => o.status !== "cancelled")
        .reduce((s, o) => s + o.total, 0),
    [data.orders]
  );
  const pendingOrdersCount = useMemo(
    () =>
      data.orders.filter(
        (o) => o.status === "pending" || o.status === "preparing"
      ).length,
    [data.orders]
  );

  const filteredOrders = useMemo(
    () =>
      data.orders.filter((o) => {
        if (orderStatusFilter !== "all" && o.status !== orderStatusFilter) {
          return false;
        }
        if (
          orderBranchFilter !== "all" &&
          String(o.branch_id) !== orderBranchFilter
        ) {
          return false;
        }
        return true;
      }),
    [data.orders, orderStatusFilter, orderBranchFilter]
  );

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return data.products.filter((p) => {
      if (
        productCatFilter !== "all" &&
        String(p.category_id) !== productCatFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        p.name_ar.toLowerCase().includes(q) ||
        p.name_fr.toLowerCase().includes(q)
      );
    });
  }, [data.products, productCatFilter, productSearch]);

  const TABS: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    {
      key: "orders",
      label: `${t("tabOrders")} (${pendingOrdersCount})`,
      icon: <ClipboardList className="h-4 w-4" />,
    },
    {
      key: "products",
      label: `${t("tabProducts")} (${data.products.length})`,
      icon: <UtensilsCrossed className="h-4 w-4" />,
    },
    {
      key: "promotions",
      label: t("tabPromotions"),
      icon: <Sparkles className="h-4 w-4" />,
    },
    {
      key: "coupons",
      label: t("tabCoupons"),
      icon: <Tag className="h-4 w-4" />,
    },
    {
      key: "appearance",
      label: t("tabAppearance"),
      icon: <Megaphone className="h-4 w-4" />,
    },
    {
      key: "branches",
      label: t("tabBranches"),
      icon: <MapPin className="h-4 w-4" />,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F7F7F8] text-[#111827]">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-neutral-800 bg-[#111827] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <motion.img
              whileHover={{ scale: 1.06 }}
              src="/images/logo.png"
              alt="Mr. Yummy"
              className="h-12 w-12 rounded-full bg-white p-0.5 object-cover shadow ring-2 ring-white/25"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-lg font-extrabold text-white">
                  {t("adminTitle")}
                </h1>
                <span className="rounded-full bg-[#E42E1B] px-2.5 py-0.5 text-[10px] font-bold">
                  CMS
                </span>
              </div>
              <p className="text-xs text-white/70">
                {t("welcome")} {adminName}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <LanguageSwitcher dark />
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => void reloadAll()}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-2 text-xs font-bold transition hover:bg-white/20"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              {t("refresh")}
            </motion.button>
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-bold text-[#111827] transition hover:bg-neutral-100"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#E42E1B]" />
              {t("previewSite")}
            </Link>
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={handleLogout}
              className="yummy-btn-primary inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold"
            >
              <LogOut className="h-3.5 w-3.5" />
              {t("logout")}
            </motion.button>
          </div>
        </div>

        {/* Nav Tabs with Sliding Motion Indicator */}
        <div className="no-scrollbar mx-auto flex max-w-7xl gap-1.5 overflow-x-auto px-4 pb-3">
          {TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`relative flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition ${
                  active ? "text-white" : "text-white/75 hover:text-white"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="adminTabPill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#E42E1B] shadow-sm"
                  />
                )}
                <span className="relative z-10 flex items-center gap-2">
                  {tab.icon}
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </header>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.95 }}
            className="fixed bottom-5 left-5 z-50 rounded-full bg-[#111827] px-5 py-3 text-sm font-bold text-white shadow-xl"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      <main className="mx-auto max-w-7xl px-4 py-6 space-y-6">
        {/* KPI Row */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <motion.div
            whileHover={{ y: -2 }}
            className="yummy-card rounded-2xl bg-white p-4"
          >
            <p className="text-xs font-bold text-neutral-500">
              {t("kpiTotalSales")}
            </p>
            <p className="tabular-nums font-display mt-1 text-2xl font-extrabold text-[#E42E1B]">
              {totalSales} {t("currency")}
            </p>
          </motion.div>
          <motion.div
            whileHover={{ y: -2 }}
            className="yummy-card rounded-2xl bg-white p-4"
          >
            <p className="text-xs font-bold text-neutral-500">
              {t("kpiActiveOrders")}
            </p>
            <p className="tabular-nums font-display mt-1 text-2xl font-extrabold text-[#111827]">
              {pendingOrdersCount}
            </p>
          </motion.div>
          <motion.div
            whileHover={{ y: -2 }}
            className="yummy-card rounded-2xl bg-white p-4"
          >
            <p className="text-xs font-bold text-neutral-500">
              {t("kpiVisibleProducts")}
            </p>
            <p className="tabular-nums font-display mt-1 text-2xl font-extrabold text-[#111827]">
              {data.products.filter((p) => p.is_visible).length} /{" "}
              {data.products.length}
            </p>
          </motion.div>
          <motion.div
            whileHover={{ y: -2 }}
            className="yummy-card rounded-2xl bg-white p-4"
          >
            <p className="text-xs font-bold text-neutral-500">
              {t("kpiActiveCoupons")}
            </p>
            <p className="tabular-nums font-display mt-1 text-2xl font-extrabold text-emerald-600">
              {data.coupons.filter((c) => c.is_active).length}
            </p>
          </motion.div>
        </div>

        {/* TAB 1: ORDERS */}
        {activeTab === "orders" && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl font-black">
                إدارة الطلبات الواردة
              </h2>
              <div className="flex flex-wrap gap-2">
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-bold"
                >
                  <option value="all">كل الحالات</option>
                  {Object.entries(STATUS_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
                <select
                  value={orderBranchFilter}
                  onChange={(e) => setOrderBranchFilter(e.target.value)}
                  className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-bold"
                >
                  <option value="all">كل الفروع</option>
                  {data.branches.map((b) => (
                    <option key={b.id} value={String(b.id)}>
                      {b.name_ar}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="rounded-3xl bg-white p-10 text-center text-sm font-bold text-gray-500">
                لا توجد طلبات مطابقة حالياً.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {filteredOrders.map((order) => {
                  const st = STATUS_LABELS[order.status];
                  return (
                    <div
                      key={order.id}
                      className="yummy-card flex flex-col justify-between rounded-3xl bg-white p-5"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
                          <div>
                            <span className="font-brand text-lg font-black text-[#E42E1B]">
                              {order.tracking_code}
                            </span>
                            <span className="mr-2 rounded-lg bg-gray-100 px-2 py-0.5 text-[11px] font-bold">
                              {order.order_type === "delivery"
                                ? "توصيل"
                                : order.order_type === "pickup"
                                  ? "استلام"
                                  : `طاولة ${order.table_number || "-"}`}
                            </span>
                            <p className="mt-0.5 text-xs text-gray-500">
                              {order.branch_name}
                            </p>
                          </div>
                          <span
                            className={`rounded-full border px-3 py-1 text-xs font-black ${st.color}`}
                          >
                            {st.label}
                          </span>
                        </div>

                        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className="text-gray-500">الزبون: </span>
                            <span className="font-bold">
                              {order.customer_name}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-500">الهاتف: </span>
                            <a
                              href={`tel:${order.customer_phone}`}
                              dir="ltr"
                              className="font-bold text-[#E42E1B]"
                            >
                              {order.customer_phone}
                            </a>
                          </div>
                          {order.delivery_zone_name && (
                            <div className="col-span-2">
                              <span className="text-gray-500">العنوان: </span>
                              <span className="font-bold">
                                {order.delivery_zone_name} —{" "}
                                {order.customer_address}
                              </span>
                            </div>
                          )}
                          {order.notes && (
                            <div className="col-span-2 rounded-xl bg-amber-50 p-2 font-bold text-amber-900">
                              ملاحظة: {order.notes}
                            </div>
                          )}
                        </div>

                        <div className="mt-3 space-y-1.5 border-t border-gray-100 pt-3 text-xs">
                          {order.items.map((it, idx) => (
                            <div key={idx} className="flex justify-between">
                              <span>
                                <strong>{it.quantity}×</strong> {it.name_ar}
                                {it.variantLabel ? ` (${it.variantLabel})` : ""}
                                {it.addons.length > 0
                                  ? ` [+ ${it.addons.map((a) => a.name_ar).join("، ")}]`
                                  : ""}
                              </span>
                              <span className="tabular-nums font-bold">
                                {it.lineTotal} دج
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="mt-4 border-t border-gray-200 pt-3">
                        <div className="mb-3 flex flex-wrap items-center justify-between text-sm font-black">
                          <span>
                            الإجمالي:{" "}
                            <span className="tabular-nums text-[#E42E1B]">
                              {order.total} دج
                            </span>
                            {order.coupon_code && (
                              <span className="mr-2 rounded bg-emerald-100 px-2 py-0.5 text-[10px] text-emerald-700">
                                كوبون {order.coupon_code} (-{order.discount_amount}{" "}
                                دج)
                              </span>
                            )}
                          </span>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => window.print()}
                              className="inline-flex items-center gap-1 text-xs font-bold text-gray-500 hover:text-[#111827]"
                            >
                              <Printer className="h-3.5 w-3.5" /> طباعة
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void apiMutate(
                                  `/api/admin/orders/${order.id}`,
                                  "DELETE",
                                  undefined,
                                  `تم حذف الطلب ${order.tracking_code}`
                                )
                              }
                              className="inline-flex items-center gap-1 text-xs font-bold text-red-500 hover:text-red-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> حذف
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {(
                            [
                              "pending",
                              "preparing",
                              "ready",
                              "delivering",
                              "completed",
                              "cancelled",
                            ] as OrderStatus[]
                          ).map((s) => (
                            <button
                              key={s}
                              type="button"
                              disabled={order.status === s}
                              onClick={() =>
                                void apiMutate(
                                  `/api/admin/orders/${order.id}`,
                                  "PATCH",
                                  { status: s },
                                  `تم تغيير حالة ${order.tracking_code} إلى ${STATUS_LABELS[s].label}`
                                )
                              }
                              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                                order.status === s
                                  ? "bg-[#111827] text-amber-300"
                                  : "bg-gray-100 text-gray-700 hover:bg-amber-400"
                              }`}
                            >
                              {STATUS_LABELS[s].label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: PRODUCTS & CATEGORIES */}
        {activeTab === "products" && (
          <section className="space-y-6">
            {/* Categories Panel */}
            <div className="yummy-card rounded-3xl bg-white p-5">
              <h2 className="font-display mb-3 flex items-center gap-2 text-lg font-black">
                <LayoutGrid className="h-5 w-5 text-[#E42E1B]" />
                إدارة التصنيفات (إظهار / إخفاء / إضافة)
              </h2>
              <div className="mb-4 flex flex-wrap gap-2">
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="اسم التصنيف بالعربية"
                  className="rounded-xl border border-gray-300 px-3 py-2 text-xs font-bold"
                />
                <input
                  type="text"
                  dir="ltr"
                  value={newCatNameFr}
                  onChange={(e) => setNewCatNameFr(e.target.value)}
                  placeholder="Category Name (FR/EN)"
                  className="rounded-xl border border-gray-300 px-3 py-2 text-left text-xs font-bold"
                />
                <input
                  type="text"
                  value={newCatDesc}
                  onChange={(e) => setNewCatDesc(e.target.value)}
                  placeholder="وصف مختصر للتصنيف"
                  className="rounded-xl border border-gray-300 px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!newCatName.trim()) return;
                    const ok = await apiMutate(
                      "/api/admin/categories",
                      "POST",
                      {
                        name_ar: newCatName,
                        name_fr: newCatNameFr,
                        description_ar: newCatDesc,
                        image_url: newCatImage,
                      },
                      "تمت إضافة التصنيف"
                    );
                    if (ok) {
                      setNewCatName("");
                      setNewCatNameFr("");
                      setNewCatDesc("");
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#111827] px-4 py-2 text-xs font-black text-white hover:bg-[#E42E1B]"
                >
                  <Plus className="h-3.5 w-3.5" /> إضافة تصنيف
                </button>
              </div>
              {editingCat && (
                <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-[#E42E1B]/40 bg-[#FFF1EF]/40 p-3">
                  <input
                    type="text"
                    value={editingCat.name_ar}
                    onChange={(e) =>
                      setEditingCat({ ...editingCat, name_ar: e.target.value })
                    }
                    className="rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-xs font-bold"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={editingCat.name_fr}
                    onChange={(e) =>
                      setEditingCat({ ...editingCat, name_fr: e.target.value })
                    }
                    className="rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-left text-xs font-bold"
                  />
                  <input
                    type="text"
                    value={editingCat.description_ar}
                    onChange={(e) =>
                      setEditingCat({
                        ...editingCat,
                        description_ar: e.target.value,
                      })
                    }
                    placeholder="الوصف"
                    className="flex-1 rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={editingCat.image_url}
                    onChange={(e) =>
                      setEditingCat({ ...editingCat, image_url: e.target.value })
                    }
                    placeholder="رابط الصورة"
                    className="w-48 rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-left text-xs"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await apiMutate(
                        `/api/admin/categories/${editingCat.id}`,
                        "PUT",
                        {
                          name_ar: editingCat.name_ar,
                          name_fr: editingCat.name_fr,
                          description_ar: editingCat.description_ar,
                          image_url: editingCat.image_url,
                        },
                        "تم تعديل التصنيف"
                      );
                      if (ok) setEditingCat(null);
                    }}
                    className="rounded-xl bg-[#E42E1B] px-3 py-1.5 text-xs font-bold text-white"
                  >
                    حفظ
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingCat(null)}
                    className="rounded-xl bg-white px-3 py-1.5 text-xs font-bold"
                  >
                    إلغاء
                  </button>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {data.categories.map((cat) => (
                  <div
                    key={cat.id}
                    className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-xs font-bold ${
                      cat.is_visible
                        ? "border-gray-200 bg-[#F7F7F8]"
                        : "border-red-200 bg-red-50 opacity-65"
                    }`}
                  >
                    <span>{pickText(cat.name_ar, cat.name_fr)}</span>
                    <button
                      type="button"
                      title="تعديل التصنيف"
                      onClick={() => setEditingCat(cat)}
                      className="rounded p-1 text-gray-600 hover:bg-white"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title={cat.is_visible ? "إخفاء عن الموقع" : "إظهار بالموقع"}
                      onClick={() =>
                        void apiMutate(
                          `/api/admin/categories/${cat.id}`,
                          "PUT",
                          { is_visible: !cat.is_visible },
                          cat.is_visible ? "تم إخفاء التصنيف" : "تم إظهار التصنيف"
                        )
                      }
                      className="rounded p-1 hover:bg-white"
                    >
                      {cat.is_visible ? (
                        <Eye className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <EyeOff className="h-3.5 w-3.5 text-red-600" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void apiMutate(
                          `/api/admin/categories/${cat.id}`,
                          "DELETE",
                          undefined,
                          "تم حذف التصنيف"
                        )
                      }
                      className="rounded p-1 text-red-500 hover:bg-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Products Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="search"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="بحث في المنتجات..."
                    className="rounded-xl border border-gray-300 bg-white py-2 pr-9 pl-3 text-xs font-bold"
                  />
                </div>
                <select
                  value={productCatFilter}
                  onChange={(e) => setProductCatFilter(e.target.value)}
                  className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-bold"
                >
                  <option value="all">كل التصنيفات</option>
                  {data.categories.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {pickText(c.name_ar, c.name_fr)}
                    </option>
                  ))}
                </select>
              </div>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={() => setEditingProduct(null)}
                className="yummy-btn-primary inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold"
              >
                <Plus className="h-4 w-4" /> إضافة منتج جديد
              </motion.button>
            </div>

            {/* Products Grid */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((p) => (
                <div
                  key={p.id}
                  className={`yummy-card flex flex-col justify-between rounded-2xl bg-white p-3.5 ${
                    !p.is_visible ? "opacity-60" : ""
                  }`}
                >
                  <div className="flex gap-3">
                    <img
                      src={p.image_url || "/images/logo.png"}
                      alt={p.name_ar}
                      className="h-16 w-16 shrink-0 rounded-xl border border-gray-200 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <h4 className="truncate text-sm font-bold">
                        {pickText(p.name_ar, p.name_fr)}
                      </h4>
                      <p className="truncate text-[11px] text-neutral-500">
                        {p.name_fr}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="tabular-nums text-sm font-extrabold text-[#E42E1B]">
                          {p.discount_price ?? p.base_price} {t("currency")}
                        </span>
                        {p.discount_price !== null &&
                          p.discount_price < p.base_price && (
                            <span className="tabular-nums text-xs text-neutral-400 line-through">
                              {p.base_price} {t("currency")}
                            </span>
                          )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5 border-t border-gray-100 pt-2.5">
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          void apiMutate(
                            `/api/admin/products/${p.id}`,
                            "PUT",
                            { is_visible: !p.is_visible },
                            p.is_visible ? "تم إخفاء المنتج" : "تم إظهار المنتج"
                          )
                        }
                        className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                          p.is_visible
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {p.is_visible ? "ظاهر" : "مخفي"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void apiMutate(
                            `/api/admin/products/${p.id}`,
                            "PUT",
                            { is_available: !p.is_available },
                            p.is_available ? "تم تعليم المنتج كنافد" : "تم توفير المنتج"
                          )
                        }
                        className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                          p.is_available
                            ? "bg-blue-100 text-blue-700"
                            : "bg-gray-200 text-gray-700"
                        }`}
                      >
                        {p.is_available ? "متوفر" : "نفد"}
                      </button>
                      <button
                        type="button"
                        title="الأكثر طلباً"
                        onClick={() =>
                          void apiMutate(
                            `/api/admin/products/${p.id}`,
                            "PUT",
                            { is_featured: !p.is_featured },
                            "تم تحديث التمييز"
                          )
                        }
                        className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                          p.is_featured
                            ? "bg-amber-400 text-[#111827]"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        <Flame className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setEditingProduct(p)}
                        className="rounded-lg bg-gray-100 p-1.5 hover:bg-amber-400"
                        title="تعديل"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void apiMutate(
                            `/api/admin/products/${p.id}`,
                            "DELETE",
                            undefined,
                            "تم حذف المنتج"
                          )
                        }
                        className="rounded-lg bg-red-50 p-1.5 text-red-600 hover:bg-red-100"
                        title="حذف"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TAB 3: PROMOTIONS */}
        {activeTab === "promotions" && (
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="yummy-card rounded-3xl bg-white p-5 lg:col-span-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-lg font-black">
                  {editingPromoId ? "تعديل العرض" : "إضافة عرض أو تخفيض جديد"}
                </h2>
                {editingPromoId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPromoId(null);
                      setPromoForm({
                        title_ar: "",
                        subtitle_ar: "",
                        badge_text: "عرض جديد",
                        promo_type: "percentage",
                        discount_value: 15,
                        bundle_price: "",
                        target_category_id: "",
                        image_url: "/images/food/broasted-chicken.jpg",
                      });
                    }}
                    className="text-xs font-bold text-gray-500 underline"
                  >
                    إلغاء التعديل
                  </button>
                )}
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const payload = {
                    ...promoForm,
                    bundle_price: promoForm.bundle_price
                      ? Number(promoForm.bundle_price)
                      : null,
                    target_category_id: promoForm.target_category_id
                      ? Number(promoForm.target_category_id)
                      : null,
                  };
                  const ok = await apiMutate(
                    editingPromoId
                      ? `/api/admin/promotions/${editingPromoId}`
                      : "/api/admin/promotions",
                    editingPromoId ? "PUT" : "POST",
                    payload,
                    editingPromoId ? "تم تحديث العرض" : "تمت إضافة العرض بنجاح"
                  );
                  if (ok) {
                    setEditingPromoId(null);
                    setPromoForm({
                      title_ar: "",
                      subtitle_ar: "",
                      badge_text: "عرض جديد",
                      promo_type: "percentage",
                      discount_value: 15,
                      bundle_price: "",
                      target_category_id: "",
                      image_url: "/images/food/broasted-chicken.jpg",
                    });
                  }
                }}
                className="space-y-3"
              >
                <input
                  required
                  type="text"
                  value={promoForm.title_ar}
                  onChange={(e) =>
                    setPromoForm({ ...promoForm, title_ar: e.target.value })
                  }
                  placeholder="عنوان العرض (مثال: عرض جمعة يمي)"
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm font-bold"
                />
                <textarea
                  rows={2}
                  value={promoForm.subtitle_ar}
                  onChange={(e) =>
                    setPromoForm({ ...promoForm, subtitle_ar: e.target.value })
                  }
                  placeholder="تفاصيل العرض للزبائن"
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={promoForm.badge_text}
                    onChange={(e) =>
                      setPromoForm({ ...promoForm, badge_text: e.target.value })
                    }
                    placeholder="الشارة (مثال: -20%)"
                    className="rounded-xl border border-gray-300 px-3 py-2 text-xs font-bold"
                  />
                  <select
                    value={promoForm.promo_type}
                    onChange={(e) =>
                      setPromoForm({
                        ...promoForm,
                        promo_type: e.target.value as
                          | "percentage"
                          | "fixed"
                          | "bundle",
                      })
                    }
                    className="rounded-xl border border-gray-300 px-3 py-2 text-xs font-bold"
                  >
                    <option value="percentage">نسبة مئوية %</option>
                    <option value="fixed">مبلغ ثابت دج</option>
                    <option value="bundle">باقة بسعر خاص</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    value={promoForm.discount_value}
                    onChange={(e) =>
                      setPromoForm({
                        ...promoForm,
                        discount_value: Number(e.target.value),
                      })
                    }
                    placeholder="قيمة الخصم"
                    className="rounded-xl border border-gray-300 px-3 py-2 text-xs font-bold"
                  />
                  <input
                    type="number"
                    value={promoForm.bundle_price}
                    onChange={(e) =>
                      setPromoForm({ ...promoForm, bundle_price: e.target.value })
                    }
                    placeholder="سعر الباقة (إن وجد)"
                    className="rounded-xl border border-gray-300 px-3 py-2 text-xs font-bold"
                  />
                </div>
                <select
                  value={promoForm.target_category_id}
                  onChange={(e) =>
                    setPromoForm({
                      ...promoForm,
                      target_category_id: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-xs font-bold"
                >
                  <option value="">بانر إعلاني عام (بدون خصم تلقائي على تصنيف)</option>
                  {data.categories.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      تطبيق الخصم تلقائياً على تصنيف: {c.name_ar}
                    </option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <input
                    type="text"
                    dir="ltr"
                    value={promoForm.image_url}
                    onChange={(e) =>
                      setPromoForm({ ...promoForm, image_url: e.target.value })
                    }
                    className="flex-1 rounded-xl border border-gray-300 px-3 py-2 text-left text-xs"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#111827] px-3 py-2 text-xs font-bold text-white">
                    <Upload className="h-3.5 w-3.5" /> رفع
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          void handleFileUpload(f, (url) =>
                            setPromoForm({ ...promoForm, image_url: url })
                          );
                        }
                      }}
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#E42E1B] py-2.5 text-xs font-black text-white"
                >
                  {editingPromoId ? "حفظ تعديل العرض" : "حفظ ونشر العرض"}
                </button>
              </form>
            </div>

            <div className="space-y-3 lg:col-span-7">
              {data.promotions.map((pr) => (
                <div
                  key={pr.id}
                  className="yummy-card flex items-center justify-between gap-3 rounded-2xl bg-white p-4"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={pr.image_url || "/images/logo.png"}
                      alt={pr.title_ar}
                      className="h-16 w-16 rounded-xl object-cover"
                    />
                    <div>
                      <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-black">
                        {pr.badge_text}
                      </span>
                      <h4 className="mt-1 text-sm font-black">{pr.title_ar}</h4>
                      <p className="text-xs text-gray-500">{pr.subtitle_ar}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPromoId(pr.id);
                        setPromoForm({
                          title_ar: pr.title_ar,
                          subtitle_ar: pr.subtitle_ar,
                          badge_text: pr.badge_text,
                          promo_type: pr.promo_type,
                          discount_value: pr.discount_value,
                          bundle_price:
                            pr.bundle_price !== null
                              ? String(pr.bundle_price)
                              : "",
                          target_category_id:
                            pr.target_category_id !== null
                              ? String(pr.target_category_id)
                              : "",
                          image_url: pr.image_url,
                        });
                      }}
                      className="rounded-xl bg-gray-100 p-2 hover:bg-amber-400"
                      title="تعديل"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void apiMutate(
                          `/api/admin/promotions/${pr.id}`,
                          "PUT",
                          { is_active: !pr.is_active },
                          "تم تحديث حالة العرض"
                        )
                      }
                      className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                        pr.is_active
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-gray-200 text-gray-600"
                      }`}
                    >
                      {pr.is_active ? "مفعل" : "متوقف"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void apiMutate(
                          `/api/admin/promotions/${pr.id}`,
                          "DELETE",
                          undefined,
                          "تم حذف العرض"
                        )
                      }
                      className="rounded-xl bg-red-50 p-2 text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TAB 4: COUPONS */}
        {activeTab === "coupons" && (
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="yummy-card rounded-3xl bg-white p-5 lg:col-span-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-lg font-black">
                  {editingCouponId ? "تعديل الكوبون" : "إنشاء كوبون تخفيض جديد"}
                </h2>
                {editingCouponId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCouponId(null);
                      setCouponForm({
                        code: "",
                        description_ar: "",
                        discount_type: "percentage",
                        discount_value: 10,
                        min_order_amount: 1000,
                        max_discount_amount: "",
                        usage_limit: "",
                        branch_id: "",
                      });
                    }}
                    className="text-xs font-bold text-gray-500 underline"
                  >
                    إلغاء التعديل
                  </button>
                )}
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const payload = {
                    ...couponForm,
                    max_discount_amount: couponForm.max_discount_amount
                      ? Number(couponForm.max_discount_amount)
                      : null,
                    usage_limit: couponForm.usage_limit
                      ? Number(couponForm.usage_limit)
                      : null,
                    branch_id: couponForm.branch_id
                      ? Number(couponForm.branch_id)
                      : null,
                  };
                  const ok = await apiMutate(
                    editingCouponId
                      ? `/api/admin/coupons/${editingCouponId}`
                      : "/api/admin/coupons",
                    editingCouponId ? "PUT" : "POST",
                    payload,
                    editingCouponId ? "تم تحديث الكوبون" : "تم إنشاء الكوبون بنجاح"
                  );
                  if (ok) {
                    setEditingCouponId(null);
                    setCouponForm({
                      code: "",
                      description_ar: "",
                      discount_type: "percentage",
                      discount_value: 10,
                      min_order_amount: 1000,
                      max_discount_amount: "",
                      usage_limit: "",
                      branch_id: "",
                    });
                  }
                }}
                className="space-y-3"
              >
                <input
                  required
                  type="text"
                  dir="ltr"
                  value={couponForm.code}
                  onChange={(e) =>
                    setCouponForm({
                      ...couponForm,
                      code: e.target.value.toUpperCase(),
                    })
                  }
                  placeholder="كود الكوبون (مثال: BATNA20)"
                  className="font-brand w-full rounded-xl border border-gray-300 px-3 py-2 text-left text-sm font-bold uppercase"
                />
                <input
                  type="text"
                  value={couponForm.description_ar}
                  onChange={(e) =>
                    setCouponForm({
                      ...couponForm,
                      description_ar: e.target.value,
                    })
                  }
                  placeholder="وصف الكوبون (مثال: خصم 20% نهاية الأسبوع)"
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={couponForm.discount_type}
                    onChange={(e) =>
                      setCouponForm({
                        ...couponForm,
                        discount_type: e.target.value as
                          | "percentage"
                          | "fixed"
                          | "free_delivery",
                      })
                    }
                    className="rounded-xl border border-gray-300 px-3 py-2 text-xs font-bold"
                  >
                    <option value="percentage">نسبة مئوية (%)</option>
                    <option value="fixed">مبلغ ثابت (دج)</option>
                    <option value="free_delivery">توصيل مجاني</option>
                  </select>
                  <input
                    type="number"
                    min={0}
                    value={couponForm.discount_value}
                    onChange={(e) =>
                      setCouponForm({
                        ...couponForm,
                        discount_value: Number(e.target.value),
                      })
                    }
                    placeholder="قيمة الخصم"
                    className="rounded-xl border border-gray-300 px-3 py-2 text-xs font-bold"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    value={couponForm.min_order_amount}
                    onChange={(e) =>
                      setCouponForm({
                        ...couponForm,
                        min_order_amount: Number(e.target.value),
                      })
                    }
                    placeholder="الحد الأدنى (دج)"
                    className="rounded-xl border border-gray-300 px-2.5 py-2 text-xs"
                  />
                  <input
                    type="number"
                    value={couponForm.max_discount_amount}
                    onChange={(e) =>
                      setCouponForm({
                        ...couponForm,
                        max_discount_amount: e.target.value,
                      })
                    }
                    placeholder="أقصى خصم"
                    className="rounded-xl border border-gray-300 px-2.5 py-2 text-xs"
                  />
                  <input
                    type="number"
                    value={couponForm.usage_limit}
                    onChange={(e) =>
                      setCouponForm({
                        ...couponForm,
                        usage_limit: e.target.value,
                      })
                    }
                    placeholder="عدد الاستخدامات"
                    className="rounded-xl border border-gray-300 px-2.5 py-2 text-xs"
                  />
                </div>
                <select
                  value={couponForm.branch_id}
                  onChange={(e) =>
                    setCouponForm({ ...couponForm, branch_id: e.target.value })
                  }
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-xs font-bold"
                >
                  <option value="">صالح في جميع الفروع</option>
                  {data.branches.map((b) => (
                    <option key={b.id} value={String(b.id)}>
                      {b.name_ar}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#E42E1B] py-2.5 text-xs font-black text-white"
                >
                  {editingCouponId ? "حفظ تعديل الكوبون" : "إنشاء وتفعيل الكوبون"}
                </button>
              </form>
            </div>

            <div className="space-y-3 lg:col-span-7">
              {data.coupons.map((c) => (
                <div
                  key={c.id}
                  className="yummy-card flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-brand rounded-lg bg-[#111827] px-3 py-1 text-sm font-bold text-amber-300">
                        {c.code}
                      </span>
                      <span className="tabular-nums text-xs font-extrabold text-[#E42E1B]">
                        {c.discount_type === "percentage"
                          ? `${c.discount_value}%`
                          : c.discount_type === "fixed"
                            ? `${c.discount_value} دج`
                            : "توصيل مجاني"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-gray-600">
                      {c.description_ar}
                    </p>
                    <p className="tabular-nums mt-1 text-[11px] text-gray-400">
                      الاستخدام: {c.used_count}
                      {c.usage_limit ? ` / ${c.usage_limit}` : ""} • الحد الأدنى:{" "}
                      {c.min_order_amount} دج
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCouponId(c.id);
                        setCouponForm({
                          code: c.code,
                          description_ar: c.description_ar,
                          discount_type: c.discount_type,
                          discount_value: c.discount_value,
                          min_order_amount: c.min_order_amount,
                          max_discount_amount:
                            c.max_discount_amount !== null
                              ? String(c.max_discount_amount)
                              : "",
                          usage_limit:
                            c.usage_limit !== null ? String(c.usage_limit) : "",
                          branch_id:
                            c.branch_id !== null ? String(c.branch_id) : "",
                        });
                      }}
                      className="rounded-xl bg-gray-100 p-2 hover:bg-amber-400"
                      title="تعديل"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void apiMutate(
                          `/api/admin/coupons/${c.id}`,
                          "PUT",
                          { is_active: !c.is_active },
                          "تم تحديث حالة الكوبون"
                        )
                      }
                      className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                        c.is_active
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-gray-200 text-gray-600"
                      }`}
                    >
                      {c.is_active ? "فعال" : "معطل"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void apiMutate(
                          `/api/admin/coupons/${c.id}`,
                          "DELETE",
                          undefined,
                          "تم حذف الكوبون"
                        )
                      }
                      className="rounded-xl bg-red-50 p-2 text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TAB 5: STOREFRONT APPEARANCE & BANNERS */}
        {activeTab === "appearance" && (
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="yummy-card space-y-4 rounded-3xl bg-white p-5 lg:col-span-6">
              <h2 className="font-display text-lg font-black">
                التحكم الكامل في ما يظهر للزبائن
              </h2>

              <div className="space-y-3 text-xs">
                <label className="flex items-center justify-between rounded-xl border border-gray-200 p-3 font-bold cursor-pointer hover:bg-gray-50">
                  <span>استقبال الطلبات الإلكترونية (مفتوح/متوقف)</span>
                  <input
                    type="checkbox"
                    checked={settingsDraft.accepting_orders === "1"}
                    onChange={(e) => {
                      const val = e.target.checked ? "1" : "0";
                      setSettingsDraft({ ...settingsDraft, accepting_orders: val });
                      void apiMutate(
                        "/api/admin/settings",
                        "PUT",
                        { accepting_orders: val },
                        val === "1" ? "تم تفعيل استقبال الطلبات" : "تم إيقاف الطلبات مؤقتاً"
                      );
                    }}
                  />
                </label>

                {settingsDraft.accepting_orders !== "1" && (
                  <div>
                    <label className="mb-1 block font-bold text-amber-700">
                      رسالة الإيقاف المؤقت للزبائن:
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.pause_message}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          pause_message: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold"
                    />
                  </div>
                )}

                <label className="flex items-center justify-between rounded-xl border border-gray-200 p-3 font-bold cursor-pointer hover:bg-gray-50">
                  <span>تفعيل الشريط الإعلاني العلوي</span>
                  <input
                    type="checkbox"
                    checked={settingsDraft.announcement_enabled === "1"}
                    onChange={(e) => {
                      const val = e.target.checked ? "1" : "0";
                      setSettingsDraft({
                        ...settingsDraft,
                        announcement_enabled: val,
                      });
                      void apiMutate(
                        "/api/admin/settings",
                        "PUT",
                        { announcement_enabled: val },
                        val === "1" ? "تم إظهار الشريط الإعلاني" : "تم إخفاء الشريط الإعلاني"
                      );
                    }}
                  />
                </label>

                <div className="flex gap-2">
                  <div className="flex-1">
                    <label className="mb-1 block font-bold">
                      نص الشريط الإعلاني:
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.announcement_text}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          announcement_text: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-gray-300 px-3 py-2 text-xs font-bold"
                    />
                  </div>
                  <div className="w-24">
                    <label className="mb-1 block font-bold">لون الشريط:</label>
                    <input
                      type="color"
                      value={settingsDraft.announcement_bg || "#E42E1B"}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          announcement_bg: e.target.value,
                        })
                      }
                      className="h-9 w-full cursor-pointer rounded-xl border border-gray-300 bg-white p-1"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  {(
                    [
                      ["hero_show_logo", "إظهار الشعار في الهيرو"],
                      ["show_promos_section", "قسم العروض والتخفيضات"],
                      ["show_coupons_section", "قسم الكوبونات"],
                      ["show_best_sellers", "قسم الأكثر طلباً"],
                      ["show_menu_sheets_gallery", "بطاقات المنيو الرسمية"],
                      ["show_branches_section", "قسم الفروع والخريطة"],
                    ] as [keyof SiteSettings, string][]
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex cursor-pointer items-center gap-2 rounded-xl bg-[#F7F7F8] p-2.5 font-bold hover:bg-neutral-200/60"
                    >
                      <input
                        type="checkbox"
                        checked={settingsDraft[key] === "1"}
                        onChange={(e) => {
                          const val = e.target.checked ? "1" : "0";
                          setSettingsDraft({
                            ...settingsDraft,
                            [key]: val,
                          });
                          void apiMutate(
                            "/api/admin/settings",
                            "PUT",
                            { [key]: val },
                            `تم تحديث: ${label}`
                          );
                        }}
                      />
                      {label}
                    </label>
                  ))}
                </div>

                <div>
                  <label className="mb-1 block font-bold">
                    الشعار النصي في الهيرو (Tagline):
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.tagline}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        tagline: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-gray-300 px-3 py-2 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-bold">
                      ملاحظة بطاقة الوفاء:
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.loyalty_note}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          loyalty_note: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-gray-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold">
                      ملاحظة الفوتر / الطلبة:
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.student_discount_note}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          student_discount_note: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-gray-300 px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-bold">رابط إنستغرام:</label>
                  <input
                    type="url"
                    dir="ltr"
                    value={settingsDraft.instagram_url}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        instagram_url: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-gray-300 px-3 py-2 text-left text-xs"
                  />
                </div>

                <button
                  type="button"
                  onClick={() =>
                    void apiMutate(
                      "/api/admin/settings",
                      "PUT",
                      settingsDraft,
                      "تم حفظ إعدادات الواجهة"
                    )
                  }
                  className="yummy-btn-primary w-full rounded-full py-3 text-xs font-bold"
                >
                  حفظ النصوص وإعدادات الواجهة
                </button>
              </div>
            </div>

            {/* Banners Manager */}
            <div className="yummy-card space-y-4 rounded-3xl bg-white p-5 lg:col-span-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-black">
                  {editingBannerId
                    ? "تعديل البنر الرئيسي"
                    : "إدارة بنرات العرض الرئيسية (Hero Banners)"}
                </h2>
                {editingBannerId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBannerId(null);
                      setBannerForm({
                        title_ar: "",
                        subtitle_ar: "",
                        cta_text_ar: "اطلب الآن",
                        cta_link: "#menu",
                        badge_text: "جديد",
                        theme_style: "crimson",
                        image_url: "/images/food/hero-feast.jpg",
                      });
                    }}
                    className="text-xs font-bold text-gray-500 underline"
                  >
                    إلغاء التعديل
                  </button>
                )}
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await apiMutate(
                    editingBannerId
                      ? `/api/admin/banners/${editingBannerId}`
                      : "/api/admin/banners",
                    editingBannerId ? "PUT" : "POST",
                    bannerForm,
                    editingBannerId ? "تم تحديث البنر" : "تمت إضافة البنر"
                  );
                  if (ok) {
                    setEditingBannerId(null);
                    setBannerForm({
                      title_ar: "",
                      subtitle_ar: "",
                      cta_text_ar: "اطلب الآن",
                      cta_link: "#menu",
                      badge_text: "جديد",
                      theme_style: "crimson",
                      image_url: "/images/food/hero-feast.jpg",
                    });
                  }
                }}
                className="space-y-2.5 border-b border-gray-200 pb-4"
              >
                <input
                  required
                  type="text"
                  value={bannerForm.title_ar}
                  onChange={(e) =>
                    setBannerForm({ ...bannerForm, title_ar: e.target.value })
                  }
                  placeholder="عنوان البنر الرئيسي"
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-xs font-bold"
                />
                <input
                  type="text"
                  value={bannerForm.subtitle_ar}
                  onChange={(e) =>
                    setBannerForm({
                      ...bannerForm,
                      subtitle_ar: e.target.value,
                    })
                  }
                  placeholder="الوصف المختصر"
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-xs"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={bannerForm.badge_text}
                    onChange={(e) =>
                      setBannerForm({
                        ...bannerForm,
                        badge_text: e.target.value,
                      })
                    }
                    placeholder="الشارة"
                    className="rounded-xl border border-gray-300 px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={bannerForm.cta_text_ar}
                    onChange={(e) =>
                      setBannerForm({
                        ...bannerForm,
                        cta_text_ar: e.target.value,
                      })
                    }
                    placeholder="نص الزر"
                    className="rounded-xl border border-gray-300 px-3 py-2 text-xs"
                  />
                  <select
                    value={bannerForm.theme_style}
                    onChange={(e) =>
                      setBannerForm({
                        ...bannerForm,
                        theme_style: e.target.value as
                          | "crimson"
                          | "obsidian"
                          | "gold",
                      })
                    }
                    className="rounded-xl border border-gray-300 px-2.5 py-2 text-xs font-bold"
                  >
                    <option value="crimson">ثيم قرمزي</option>
                    <option value="obsidian">ثيم داكن</option>
                    <option value="gold">ثيم ذهبي</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    dir="ltr"
                    value={bannerForm.image_url}
                    onChange={(e) =>
                      setBannerForm({
                        ...bannerForm,
                        image_url: e.target.value,
                      })
                    }
                    className="flex-1 rounded-xl border border-gray-300 px-3 py-2 text-left text-xs"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#111827] px-3 py-2 text-xs font-bold text-white">
                    <Upload className="h-3.5 w-3.5" /> رفع
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          void handleFileUpload(f, (url) =>
                            setBannerForm({ ...bannerForm, image_url: url })
                          );
                        }
                      }}
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  className="yummy-btn-dark w-full rounded-full py-2.5 text-xs font-bold"
                >
                  {editingBannerId ? "حفظ تعديل البنر" : "+ إضافة بنر جديد"}
                </button>
              </form>

              <div className="space-y-2.5">
                {data.banners.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-gray-200 p-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <img
                        src={b.image_url}
                        alt={b.title_ar}
                        className="h-12 w-16 rounded-lg object-cover"
                      />
                      <div>
                        <p className="text-xs font-black">{b.title_ar}</p>
                        <p className="text-[11px] text-gray-500">
                          {b.badge_text} • {b.theme_style}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBannerId(b.id);
                          setBannerForm({
                            title_ar: b.title_ar,
                            subtitle_ar: b.subtitle_ar,
                            cta_text_ar: b.cta_text_ar,
                            cta_link: b.cta_link,
                            badge_text: b.badge_text,
                            theme_style: b.theme_style,
                            image_url: b.image_url,
                          });
                        }}
                        className="rounded-lg bg-gray-100 p-1.5 hover:bg-amber-400"
                        title="تعديل"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void apiMutate(
                            `/api/admin/banners/${b.id}`,
                            "PUT",
                            { is_active: !b.is_active },
                            "تم تحديث البنر"
                          )
                        }
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                          b.is_active
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-gray-200 text-gray-600"
                        }`}
                      >
                        {b.is_active ? "ظاهر" : "مخفي"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void apiMutate(
                            `/api/admin/banners/${b.id}`,
                            "DELETE",
                            undefined,
                            "تم حذف البنر"
                          )
                        }
                        className="rounded-lg bg-red-50 p-1.5 text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* TAB 6: BRANCHES & DELIVERY ZONES */}
        {activeTab === "branches" && (
          <section className="space-y-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {data.branches.map((b) => (
                <div
                  key={b.id}
                  className="yummy-card space-y-3 rounded-3xl bg-white p-5"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-black text-[#111827]">
                      {b.name_ar}
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        void apiMutate(
                          `/api/admin/branches/${b.id}`,
                          "PUT",
                          { is_open: !b.is_open },
                          b.is_open ? "تم إغلاق الفرع" : "تم فتح الفرع"
                        )
                      }
                      className={`rounded-xl px-3 py-1.5 text-xs font-black ${
                        b.is_open
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {b.is_open ? "مفتوح حالياً" : "مغلق"}
                    </button>
                  </div>
                  <p className="text-xs text-gray-600">{b.address_ar}</p>
                  <p className="text-xs font-bold">
                    {b.weekday_hours} | {b.friday_hours}
                  </p>
                  <div className="flex flex-wrap gap-2 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() =>
                        void apiMutate(`/api/admin/branches/${b.id}`, "PUT", {
                          delivery_enabled: !b.delivery_enabled,
                        })
                      }
                      className={`rounded-lg px-2.5 py-1 ${
                        b.delivery_enabled
                          ? "bg-amber-400 text-[#111827]"
                          : "bg-gray-200 text-gray-500"
                      }`}
                    >
                      توصيل: {b.delivery_enabled ? "مفعل" : "متوقف"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void apiMutate(`/api/admin/branches/${b.id}`, "PUT", {
                          pickup_enabled: !b.pickup_enabled,
                        })
                      }
                      className={`rounded-lg px-2.5 py-1 ${
                        b.pickup_enabled
                          ? "bg-amber-400 text-[#111827]"
                          : "bg-gray-200 text-gray-500"
                      }`}
                    >
                      استلام: {b.pickup_enabled ? "مفعل" : "متوقف"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void apiMutate(`/api/admin/branches/${b.id}`, "PUT", {
                          dine_in_enabled: !b.dine_in_enabled,
                        })
                      }
                      className={`rounded-lg px-2.5 py-1 ${
                        b.dine_in_enabled
                          ? "bg-amber-400 text-[#111827]"
                          : "bg-gray-200 text-gray-500"
                      }`}
                    >
                      صالة: {b.dine_in_enabled ? "مفعل" : "متوقف"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingBranch({
                          id: b.id,
                          name_ar: b.name_ar,
                          address_ar: b.address_ar,
                          weekday_hours: b.weekday_hours,
                          friday_hours: b.friday_hours,
                          phonesText: b.phones.join(", "),
                          maps_url: b.maps_url,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-2.5 py-1 hover:bg-amber-400"
                    >
                      <Pencil className="h-3 w-3" /> تعديل البيانات
                    </button>
                  </div>

                  {editingBranch?.id === b.id && (
                    <div className="mt-3 space-y-2 rounded-2xl border border-gray-200 bg-[#F7F7F8] p-3 text-xs">
                      <input
                        type="text"
                        value={editingBranch.name_ar}
                        onChange={(e) =>
                          setEditingBranch({
                            ...editingBranch,
                            name_ar: e.target.value,
                          })
                        }
                        placeholder="اسم الفرع"
                        className="w-full rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 font-bold"
                      />
                      <input
                        type="text"
                        value={editingBranch.address_ar}
                        onChange={(e) =>
                          setEditingBranch({
                            ...editingBranch,
                            address_ar: e.target.value,
                          })
                        }
                        placeholder="العنوان"
                        className="w-full rounded-lg border border-gray-300 bg-white px-2.5 py-1.5"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={editingBranch.weekday_hours}
                          onChange={(e) =>
                            setEditingBranch({
                              ...editingBranch,
                              weekday_hours: e.target.value,
                            })
                          }
                          placeholder="أوقات الأسبوع"
                          className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5"
                        />
                        <input
                          type="text"
                          value={editingBranch.friday_hours}
                          onChange={(e) =>
                            setEditingBranch({
                              ...editingBranch,
                              friday_hours: e.target.value,
                            })
                          }
                          placeholder="أوقات الجمعة"
                          className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5"
                        />
                      </div>
                      <input
                        type="text"
                        dir="ltr"
                        value={editingBranch.phonesText}
                        onChange={(e) =>
                          setEditingBranch({
                            ...editingBranch,
                            phonesText: e.target.value,
                          })
                        }
                        placeholder="0676818999, 0556651087"
                        className="w-full rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-left"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            const phones = editingBranch.phonesText
                              .split(",")
                              .map((x) => x.trim())
                              .filter(Boolean);
                            const ok = await apiMutate(
                              `/api/admin/branches/${b.id}`,
                              "PUT",
                              {
                                name_ar: editingBranch.name_ar,
                                address_ar: editingBranch.address_ar,
                                weekday_hours: editingBranch.weekday_hours,
                                friday_hours: editingBranch.friday_hours,
                                phones,
                                maps_url: editingBranch.maps_url,
                              },
                              "تم تحديث بيانات الفرع"
                            );
                            if (ok) setEditingBranch(null);
                          }}
                          className="rounded-lg bg-[#E42E1B] px-3 py-1.5 font-bold text-white"
                        >
                          حفظ
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingBranch(null)}
                          className="rounded-lg bg-white px-3 py-1.5 font-bold"
                        >
                          إلغاء
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="yummy-card rounded-3xl bg-white p-5">
              <h3 className="font-display mb-3 text-lg font-black">
                مناطق وأسعار التوصيل في باتنة
              </h3>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await apiMutate(
                    "/api/admin/zones",
                    "POST",
                    zoneForm,
                    "تمت إضافة منطقة التوصيل"
                  );
                  if (ok) setZoneForm({ ...zoneForm, name_ar: "" });
                }}
                className="mb-4 flex flex-wrap gap-2"
              >
                <input
                  required
                  type="text"
                  value={zoneForm.name_ar}
                  onChange={(e) =>
                    setZoneForm({ ...zoneForm, name_ar: e.target.value })
                  }
                  placeholder="اسم الحي / المنطقة"
                  className="flex-1 rounded-xl border border-gray-300 px-3 py-2 text-xs font-bold"
                />
                <input
                  type="number"
                  value={zoneForm.fee}
                  onChange={(e) =>
                    setZoneForm({ ...zoneForm, fee: Number(e.target.value) })
                  }
                  placeholder="السعر دج"
                  className="w-28 rounded-xl border border-gray-300 px-3 py-2 text-xs font-bold"
                />
                <input
                  type="number"
                  value={zoneForm.estimated_minutes}
                  onChange={(e) =>
                    setZoneForm({
                      ...zoneForm,
                      estimated_minutes: Number(e.target.value),
                    })
                  }
                  placeholder="الدقائق"
                  className="w-24 rounded-xl border border-gray-300 px-3 py-2 text-xs font-bold"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#111827] px-4 py-2 text-xs font-black text-white hover:bg-[#E42E1B]"
                >
                  + إضافة منطقة
                </button>
              </form>

              {editingZone && (
                <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-[#E42E1B]/40 bg-[#FFF1EF]/40 p-3 text-xs">
                  <input
                    type="text"
                    value={editingZone.name_ar}
                    onChange={(e) =>
                      setEditingZone({ ...editingZone, name_ar: e.target.value })
                    }
                    className="flex-1 rounded-xl border border-gray-300 bg-white px-3 py-1.5 font-bold"
                  />
                  <input
                    type="number"
                    value={editingZone.fee}
                    onChange={(e) =>
                      setEditingZone({
                        ...editingZone,
                        fee: Number(e.target.value),
                      })
                    }
                    className="w-24 rounded-xl border border-gray-300 bg-white px-3 py-1.5 font-bold"
                  />
                  <input
                    type="number"
                    value={editingZone.estimated_minutes}
                    onChange={(e) =>
                      setEditingZone({
                        ...editingZone,
                        estimated_minutes: Number(e.target.value),
                      })
                    }
                    className="w-20 rounded-xl border border-gray-300 bg-white px-3 py-1.5 font-bold"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await apiMutate(
                        `/api/admin/zones/${editingZone.id}`,
                        "PUT",
                        {
                          name_ar: editingZone.name_ar,
                          fee: editingZone.fee,
                          estimated_minutes: editingZone.estimated_minutes,
                        },
                        "تم تعديل المنطقة"
                      );
                      if (ok) setEditingZone(null);
                    }}
                    className="rounded-xl bg-[#E42E1B] px-3 py-1.5 font-bold text-white"
                  >
                    حفظ
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingZone(null)}
                    className="rounded-xl bg-white px-3 py-1.5 font-bold"
                  >
                    إلغاء
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {data.deliveryZones.map((z) => (
                  <div
                    key={z.id}
                    className="flex items-center justify-between rounded-2xl border border-gray-200 p-3 text-xs"
                  >
                    <div>
                      <p className="font-extrabold">{z.name_ar}</p>
                      <p className="tabular-nums text-gray-500">
                        {z.fee} دج • ~{z.estimated_minutes} دقيقة
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingZone(z)}
                        className="rounded-lg bg-gray-100 p-1.5 hover:bg-amber-400"
                        title="تعديل"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void apiMutate(
                            `/api/admin/zones/${z.id}`,
                            "PUT",
                            { is_active: !z.is_active },
                            "تم التحديث"
                          )
                        }
                        className={`rounded-lg px-2 py-1 font-bold ${
                          z.is_active
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-gray-200 text-gray-500"
                        }`}
                      >
                        {z.is_active ? "مفعلة" : "معطلة"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void apiMutate(
                            `/api/admin/zones/${z.id}`,
                            "DELETE",
                            undefined,
                            "تم الحذف"
                          )
                        }
                        className="rounded-lg bg-red-50 p-1.5 text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      {editingProduct !== undefined && (
        <ProductEditorModal
          product={editingProduct}
          categories={data.categories}
          branches={data.branches}
          onClose={() => setEditingProduct(undefined)}
          onSaved={() => {
            showToast("تم حفظ المنتج بنجاح");
            broadcastSync();
            void reloadAll();
          }}
        />
      )}
    </div>
  );
}
