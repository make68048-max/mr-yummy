import { unstable_noStore as noStore } from "next/cache";
import { queryAll, queryOne } from "./db";
import type {
  Banner,
  Branch,
  Category,
  Coupon,
  DeliveryZone,
  Order,
  OrderItemInput,
  OrderItemSnapshot,
  OrderStatus,
  OrderType,
  Product,
  ProductAddon,
  ProductVariant,
  Promotion,
  SiteSettings,
  StorefrontPayload,
} from "./types";

function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function getSettingsMap(): Promise<SiteSettings> {
  const rows = await queryAll<{ key: string; value: string }>(
    "SELECT key, value FROM site_settings"
  );
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  return {
    store_name: map.store_name || "Mr. Yummy Batna",
    tagline: map.tagline || "Fresh & Tasty",
    announcement_enabled: map.announcement_enabled ?? "1",
    announcement_text: map.announcement_text || "",
    announcement_bg: map.announcement_bg || "#E42E1B",
    hero_show_logo: map.hero_show_logo ?? "1",
    show_promos_section: map.show_promos_section ?? "1",
    show_coupons_section: map.show_coupons_section ?? "1",
    show_best_sellers: map.show_best_sellers ?? "1",
    show_branches_section: map.show_branches_section ?? "1",
    show_menu_sheets_gallery: map.show_menu_sheets_gallery ?? "1",
    accepting_orders: map.accepting_orders ?? "1",
    pause_message: map.pause_message || "",
    instagram_url:
      map.instagram_url || "https://www.instagram.com/mr_yummy_batna",
    threads_url: map.threads_url || "https://www.threads.com/@mr_yummy_batna",
    loyalty_note: map.loyalty_note || "",
    student_discount_note: map.student_discount_note || "",
  };
}

function mapBranch(row: Record<string, unknown>): Branch {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    name_ar: String(row.name_ar),
    name_fr: String(row.name_fr),
    address_ar: String(row.address_ar),
    address_fr: String(row.address_fr),
    maps_url: String(row.maps_url || ""),
    phones: parseJson<string[]>(String(row.phones_json || "[]"), []),
    weekday_hours: String(row.weekday_hours || ""),
    friday_hours: String(row.friday_hours || ""),
    is_open: Boolean(row.is_open),
    delivery_enabled: Boolean(row.delivery_enabled),
    pickup_enabled: Boolean(row.pickup_enabled),
    dine_in_enabled: Boolean(row.dine_in_enabled),
    sort_order: Number(row.sort_order || 0),
  };
}

function mapCategory(row: Record<string, unknown>): Category {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    name_ar: String(row.name_ar),
    name_fr: String(row.name_fr),
    description_ar: String(row.description_ar || ""),
    icon: String(row.icon || "utensils"),
    image_url: String(row.image_url || ""),
    sort_order: Number(row.sort_order || 0),
    is_visible: Boolean(row.is_visible),
    is_featured: Boolean(row.is_featured),
  };
}

function mapProduct(row: Record<string, unknown>): Product {
  return {
    id: Number(row.id),
    category_id: Number(row.category_id),
    slug: String(row.slug),
    name_ar: String(row.name_ar),
    name_fr: String(row.name_fr),
    description_ar: String(row.description_ar || ""),
    image_url: String(row.image_url || "/images/logo.png"),
    base_price: Number(row.base_price),
    discount_price:
      row.discount_price != null ? Number(row.discount_price) : null,
    is_available: Boolean(row.is_available),
    is_visible: Boolean(row.is_visible),
    is_featured: Boolean(row.is_featured),
    badge_text: row.badge_text ? String(row.badge_text) : null,
    variants: parseJson<ProductVariant[]>(
      String(row.variants_json || "[]"),
      []
    ),
    addons: parseJson<ProductAddon[]>(String(row.addons_json || "[]"), []),
    branch_ids: parseJson<number[]>(
      String(row.branch_ids_json || "[1,2]"),
      [1, 2]
    ),
    sort_order: Number(row.sort_order || 0),
    created_at: String(row.created_at || ""),
  };
}

function mapPromotion(row: Record<string, unknown>): Promotion {
  return {
    id: Number(row.id),
    title_ar: String(row.title_ar),
    subtitle_ar: String(row.subtitle_ar || ""),
    badge_text: String(row.badge_text || "عرض خاص"),
    promo_type: (row.promo_type as Promotion["promo_type"]) || "percentage",
    discount_value: Number(row.discount_value || 0),
    bundle_price: row.bundle_price != null ? Number(row.bundle_price) : null,
    target_category_id:
      row.target_category_id != null ? Number(row.target_category_id) : null,
    target_product_ids: parseJson<number[]>(
      String(row.target_product_ids_json || "[]"),
      []
    ),
    image_url: String(row.image_url || ""),
    starts_at: row.starts_at ? String(row.starts_at) : null,
    ends_at: row.ends_at ? String(row.ends_at) : null,
    is_active: Boolean(row.is_active),
    show_on_home: Boolean(row.show_on_home),
    sort_order: Number(row.sort_order || 0),
  };
}

function mapCoupon(row: Record<string, unknown>): Coupon {
  return {
    id: Number(row.id),
    code: String(row.code).toUpperCase(),
    description_ar: String(row.description_ar || ""),
    discount_type: (row.discount_type as Coupon["discount_type"]) || "percentage",
    discount_value: Number(row.discount_value || 0),
    min_order_amount: Number(row.min_order_amount || 0),
    max_discount_amount:
      row.max_discount_amount != null ? Number(row.max_discount_amount) : null,
    usage_limit: row.usage_limit != null ? Number(row.usage_limit) : null,
    used_count: Number(row.used_count || 0),
    branch_id: row.branch_id != null ? Number(row.branch_id) : null,
    starts_at: row.starts_at ? String(row.starts_at) : null,
    ends_at: row.ends_at ? String(row.ends_at) : null,
    is_active: Boolean(row.is_active),
    created_at: String(row.created_at || ""),
  };
}

function mapBanner(row: Record<string, unknown>): Banner {
  return {
    id: Number(row.id),
    title_ar: String(row.title_ar),
    subtitle_ar: String(row.subtitle_ar || ""),
    cta_text_ar: String(row.cta_text_ar || "اطلب الآن"),
    cta_link: String(row.cta_link || "#menu"),
    image_url: String(row.image_url || ""),
    badge_text: String(row.badge_text || ""),
    theme_style: (row.theme_style as Banner["theme_style"]) || "crimson",
    sort_order: Number(row.sort_order || 0),
    is_active: Boolean(row.is_active),
  };
}

function mapZone(row: Record<string, unknown>): DeliveryZone {
  return {
    id: Number(row.id),
    name_ar: String(row.name_ar),
    fee: Number(row.fee || 0),
    estimated_minutes: Number(row.estimated_minutes || 30),
    is_active: Boolean(row.is_active),
    sort_order: Number(row.sort_order || 0),
  };
}

export function mapOrder(row: Record<string, unknown>): Order {
  return {
    id: Number(row.id),
    tracking_code: String(row.tracking_code),
    branch_id: Number(row.branch_id),
    branch_name: row.branch_name ? String(row.branch_name) : undefined,
    order_type: row.order_type as OrderType,
    table_number: row.table_number ? String(row.table_number) : null,
    delivery_zone_id:
      row.delivery_zone_id != null ? Number(row.delivery_zone_id) : null,
    delivery_zone_name: row.delivery_zone_name
      ? String(row.delivery_zone_name)
      : null,
    customer_name: String(row.customer_name),
    customer_phone: String(row.customer_phone),
    customer_address: row.customer_address
      ? String(row.customer_address)
      : null,
    notes: row.notes ? String(row.notes) : null,
    items: parseJson<OrderItemSnapshot[]>(String(row.items_json || "[]"), []),
    subtotal: Number(row.subtotal),
    discount_amount: Number(row.discount_amount || 0),
    delivery_fee: Number(row.delivery_fee || 0),
    total: Number(row.total),
    coupon_code: row.coupon_code ? String(row.coupon_code) : null,
    status: row.status as OrderStatus,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function isWithinDateWindow(
  startsAt: string | null,
  endsAt: string | null
): boolean {
  const now = Date.now();
  if (startsAt && new Date(startsAt).getTime() > now) return false;
  if (endsAt && new Date(endsAt).getTime() < now) return false;
  return true;
}

function applyPromotionToProduct(
  product: Product,
  activePromos: Promotion[]
): Product {
  let effectiveDiscount = product.discount_price;
  for (const pr of activePromos) {
    if (pr.discount_value <= 0 || pr.promo_type === "bundle") continue;
    const matchesCategory =
      pr.target_category_id !== null &&
      pr.target_category_id === product.category_id;
    const matchesProduct =
      pr.target_product_ids.length > 0 &&
      pr.target_product_ids.includes(product.id);
    if (!matchesCategory && !matchesProduct) continue;

    let candidate: number | null = null;
    if (pr.promo_type === "percentage") {
      candidate = Math.max(
        0,
        Math.round(product.base_price * (1 - pr.discount_value / 100))
      );
    } else if (pr.promo_type === "fixed") {
      candidate = Math.max(0, product.base_price - pr.discount_value);
    }
    if (
      candidate !== null &&
      candidate < product.base_price &&
      (effectiveDiscount === null || candidate < effectiveDiscount)
    ) {
      effectiveDiscount = candidate;
    }
  }
  return effectiveDiscount !== product.discount_price
    ? { ...product, discount_price: effectiveDiscount }
    : product;
}

export async function getStorefrontData(): Promise<StorefrontPayload> {
  noStore();
  const [
    settings,
    branchRows,
    catRows,
    prodRows,
    promoRows,
    couponRows,
    bannerRows,
    zoneRows,
  ] = await Promise.all([
    getSettingsMap(),
    queryAll("SELECT * FROM branches ORDER BY sort_order ASC, id ASC"),
    queryAll(
      "SELECT * FROM categories WHERE is_visible = 1 ORDER BY sort_order ASC, id ASC"
    ),
    queryAll(
      "SELECT * FROM products WHERE is_visible = 1 ORDER BY sort_order ASC, id ASC"
    ),
    queryAll(
      "SELECT * FROM promotions WHERE is_active = 1 ORDER BY sort_order ASC, id ASC"
    ),
    queryAll("SELECT * FROM coupons WHERE is_active = 1 ORDER BY id DESC"),
    queryAll(
      "SELECT * FROM banners WHERE is_active = 1 ORDER BY sort_order ASC, id ASC"
    ),
    queryAll(
      "SELECT * FROM delivery_zones WHERE is_active = 1 ORDER BY sort_order ASC, id ASC"
    ),
  ]);

  const branches = branchRows.map(mapBranch);
  const categories = catRows.map(mapCategory);
  const allActivePromos = promoRows
    .map(mapPromotion)
    .filter((pr) => isWithinDateWindow(pr.starts_at, pr.ends_at));
  const promotions = allActivePromos.filter((pr) => pr.show_on_home);

  const visibleCatIds = new Set(categories.map((c) => c.id));
  const products = prodRows
    .map(mapProduct)
    .filter((p) => visibleCatIds.has(p.category_id))
    .map((p) => applyPromotionToProduct(p, allActivePromos));

  const publicCoupons = couponRows
    .map(mapCoupon)
    .filter(
      (c) =>
        isWithinDateWindow(c.starts_at, c.ends_at) &&
        (c.usage_limit === null || c.used_count < c.usage_limit)
    )
    .map((c) => ({
      id: c.id,
      code: c.code,
      description_ar: c.description_ar,
      discount_type: c.discount_type,
      discount_value: c.discount_value,
      min_order_amount: c.min_order_amount,
      ends_at: c.ends_at,
    }));

  return {
    settings,
    branches,
    categories,
    products,
    promotions,
    publicCoupons,
    banners: bannerRows.map(mapBanner),
    deliveryZones: zoneRows.map(mapZone),
  };
}

export async function getAllAdminData() {
  noStore();
  const [
    settings,
    branchRows,
    catRows,
    prodRows,
    promoRows,
    couponRows,
    bannerRows,
    zoneRows,
    orderRows,
  ] = await Promise.all([
    getSettingsMap(),
    queryAll("SELECT * FROM branches ORDER BY sort_order ASC, id ASC"),
    queryAll("SELECT * FROM categories ORDER BY sort_order ASC, id ASC"),
    queryAll("SELECT * FROM products ORDER BY sort_order ASC, id ASC"),
    queryAll("SELECT * FROM promotions ORDER BY sort_order ASC, id ASC"),
    queryAll("SELECT * FROM coupons ORDER BY id DESC"),
    queryAll("SELECT * FROM banners ORDER BY sort_order ASC, id ASC"),
    queryAll("SELECT * FROM delivery_zones ORDER BY sort_order ASC, id ASC"),
    queryAll(
      `SELECT o.*, b.name_ar as branch_name
       FROM orders o
       LEFT JOIN branches b ON b.id = o.branch_id
       ORDER BY o.id DESC
       LIMIT 200`
    ),
  ]);

  return {
    settings,
    branches: branchRows.map(mapBranch),
    categories: catRows.map(mapCategory),
    products: prodRows.map(mapProduct),
    promotions: promoRows.map(mapPromotion),
    coupons: couponRows.map(mapCoupon),
    banners: bannerRows.map(mapBanner),
    deliveryZones: zoneRows.map(mapZone),
    orders: orderRows.map(mapOrder),
  };
}

export async function validateCouponForOrder(params: {
  code: string;
  subtotal: number;
  deliveryFee: number;
  branchId?: number;
}): Promise<{
  valid: boolean;
  error?: string;
  coupon?: Coupon;
  discountAmount: number;
  effectiveDeliveryFee: number;
}> {
  const cleanCode = params.code.trim().toUpperCase();
  if (!cleanCode) {
    return {
      valid: false,
      error: "يرجى إدخال كود الخصم",
      discountAmount: 0,
      effectiveDeliveryFee: params.deliveryFee,
    };
  }

  const row = await queryOne(
    "SELECT * FROM coupons WHERE UPPER(code) = $1",
    [cleanCode]
  );

  if (!row) {
    return {
      valid: false,
      error: "كود الخصم غير موجود",
      discountAmount: 0,
      effectiveDeliveryFee: params.deliveryFee,
    };
  }
  const coupon = mapCoupon(row);

  if (!coupon.is_active) {
    return {
      valid: false,
      error: "هذا الكوبون غير مفعل حالياً",
      discountAmount: 0,
      effectiveDeliveryFee: params.deliveryFee,
    };
  }
  if (!isWithinDateWindow(coupon.starts_at, coupon.ends_at)) {
    return {
      valid: false,
      error: "انتهت صلاحية هذا الكوبون أو لم يبدأ بعد",
      discountAmount: 0,
      effectiveDeliveryFee: params.deliveryFee,
    };
  }
  if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) {
    return {
      valid: false,
      error: "تم استنفاد الحد الأقصى لاستخدام هذا الكوبون",
      discountAmount: 0,
      effectiveDeliveryFee: params.deliveryFee,
    };
  }
  if (
    coupon.branch_id !== null &&
    params.branchId &&
    coupon.branch_id !== params.branchId
  ) {
    return {
      valid: false,
      error: "هذا الكوبون مخصص لفرع آخر",
      discountAmount: 0,
      effectiveDeliveryFee: params.deliveryFee,
    };
  }
  if (params.subtotal < coupon.min_order_amount) {
    return {
      valid: false,
      error: `الحد الأدنى لتفعيل الكوبون هو ${coupon.min_order_amount} دج`,
      discountAmount: 0,
      effectiveDeliveryFee: params.deliveryFee,
    };
  }

  let discountAmount = 0;
  let effectiveDeliveryFee = params.deliveryFee;

  if (coupon.discount_type === "percentage") {
    discountAmount = Math.round((params.subtotal * coupon.discount_value) / 100);
    if (coupon.max_discount_amount !== null) {
      discountAmount = Math.min(discountAmount, coupon.max_discount_amount);
    }
  } else if (coupon.discount_type === "fixed") {
    discountAmount = Math.min(params.subtotal, coupon.discount_value);
  } else if (coupon.discount_type === "free_delivery") {
    effectiveDeliveryFee = 0;
  }

  return {
    valid: true,
    coupon,
    discountAmount,
    effectiveDeliveryFee,
  };
}

export async function buildOrderSnapshotAndTotal(params: {
  items: OrderItemInput[];
  branchId: number;
  orderType: OrderType;
  deliveryZoneId?: number | null;
  couponCode?: string | null;
}) {
  if (!params.items.length) {
    throw new Error("السلة فارغة");
  }

  const promoRows = await queryAll(
    "SELECT * FROM promotions WHERE is_active = 1"
  );
  const activePromos = promoRows
    .map(mapPromotion)
    .filter((pr) => isWithinDateWindow(pr.starts_at, pr.ends_at));

  const snapshots: OrderItemSnapshot[] = [];
  let subtotal = 0;

  for (const input of params.items) {
    const qty = Math.max(
      1,
      Math.min(50, Math.floor(Number(input.quantity) || 1))
    );
    const prodRow = await queryOne(
      "SELECT * FROM products WHERE id = $1 AND is_visible = 1",
      [input.productId]
    );
    if (!prodRow) {
      throw new Error("أحد المنتجات المختارة غير متاح حالياً");
    }
    const product = applyPromotionToProduct(mapProduct(prodRow), activePromos);
    if (!product.is_available) {
      throw new Error(`المنتج "${product.name_ar}" غير متوفر حالياً`);
    }

    let unitPrice =
      product.discount_price !== null &&
      product.discount_price < product.base_price
        ? product.discount_price
        : product.base_price;
    let variantLabel: string | null = null;
    let variantId: string | null = null;

    if (product.variants.length > 0) {
      const chosen =
        product.variants.find((v) => v.id === input.variantId) ||
        product.variants[0];
      variantId = chosen.id;
      variantLabel = chosen.label_ar;
      unitPrice = chosen.price;
      if (
        product.discount_price !== null &&
        product.discount_price < product.base_price &&
        product.base_price > 0
      ) {
        const ratio = product.discount_price / product.base_price;
        unitPrice = Math.round(chosen.price * ratio);
      }
    }

    const chosenAddons: ProductAddon[] = [];
    if (Array.isArray(input.addonIds) && input.addonIds.length > 0) {
      for (const aId of input.addonIds) {
        const found = product.addons.find((a) => a.id === aId);
        if (found) chosenAddons.push(found);
      }
    }

    const addonsSum = chosenAddons.reduce((s, a) => s + a.price, 0);
    const lineTotal = (unitPrice + addonsSum) * qty;
    subtotal += lineTotal;

    snapshots.push({
      productId: product.id,
      name_ar: product.name_ar,
      name_fr: product.name_fr,
      image_url: product.image_url,
      variantId,
      variantLabel,
      unitBasePrice: unitPrice,
      addons: chosenAddons,
      quantity: qty,
      lineTotal,
      notes: input.notes?.trim() || undefined,
    });
  }

  let deliveryFee = 0;
  let deliveryZoneName: string | null = null;
  let deliveryZoneId: number | null = null;

  if (params.orderType === "delivery") {
    if (!params.deliveryZoneId) {
      throw new Error("يرجى اختيار منطقة التوصيل في باتنة");
    }
    const zoneRow = await queryOne(
      "SELECT * FROM delivery_zones WHERE id = $1 AND is_active = 1",
      [params.deliveryZoneId]
    );
    if (!zoneRow) {
      throw new Error("منطقة التوصيل المختارة غير صالحة");
    }
    const zone = mapZone(zoneRow);
    deliveryFee = zone.fee;
    deliveryZoneId = zone.id;
    deliveryZoneName = zone.name_ar;
  }

  let discountAmount = 0;
  let effectiveDeliveryFee = deliveryFee;
  let appliedCouponCode: string | null = null;

  if (params.couponCode && params.couponCode.trim()) {
    const check = await validateCouponForOrder({
      code: params.couponCode,
      subtotal,
      deliveryFee,
      branchId: params.branchId,
    });
    if (!check.valid || !check.coupon) {
      throw new Error(check.error || "كوبون غير صالح");
    }
    discountAmount = check.discountAmount;
    effectiveDeliveryFee = check.effectiveDeliveryFee;
    appliedCouponCode = check.coupon.code;
  }

  const total = Math.max(0, subtotal - discountAmount + effectiveDeliveryFee);

  return {
    snapshots,
    subtotal,
    discountAmount,
    deliveryFee: effectiveDeliveryFee,
    total,
    deliveryZoneId,
    deliveryZoneName,
    appliedCouponCode,
  };
}
