export interface ProductVariant {
  id: string;
  label_ar: string;
  label_fr?: string;
  price: number;
}

export interface ProductAddon {
  id: string;
  name_ar: string;
  name_fr?: string;
  price: number;
}

export interface Branch {
  id: number;
  slug: string;
  name_ar: string;
  name_fr: string;
  address_ar: string;
  address_fr: string;
  maps_url: string;
  phones: string[];
  weekday_hours: string;
  friday_hours: string;
  is_open: boolean;
  delivery_enabled: boolean;
  pickup_enabled: boolean;
  dine_in_enabled: boolean;
  sort_order: number;
}

export interface Category {
  id: number;
  slug: string;
  name_ar: string;
  name_fr: string;
  description_ar: string;
  icon: string;
  image_url: string;
  sort_order: number;
  is_visible: boolean;
  is_featured: boolean;
}

export interface Product {
  id: number;
  category_id: number;
  slug: string;
  name_ar: string;
  name_fr: string;
  description_ar: string;
  image_url: string;
  base_price: number;
  discount_price: number | null;
  is_available: boolean;
  is_visible: boolean;
  is_featured: boolean;
  badge_text: string | null;
  variants: ProductVariant[];
  addons: ProductAddon[];
  branch_ids: number[];
  sort_order: number;
  created_at: string;
}

export interface Promotion {
  id: number;
  title_ar: string;
  subtitle_ar: string;
  badge_text: string;
  promo_type: "percentage" | "fixed" | "bundle";
  discount_value: number;
  bundle_price: number | null;
  target_category_id: number | null;
  target_product_ids: number[];
  image_url: string;
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
  show_on_home: boolean;
  sort_order: number;
}

export interface Coupon {
  id: number;
  code: string;
  description_ar: string;
  discount_type: "percentage" | "fixed" | "free_delivery";
  discount_value: number;
  min_order_amount: number;
  max_discount_amount: number | null;
  usage_limit: number | null;
  used_count: number;
  branch_id: number | null;
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Banner {
  id: number;
  title_ar: string;
  subtitle_ar: string;
  cta_text_ar: string;
  cta_link: string;
  image_url: string;
  badge_text: string;
  theme_style: "crimson" | "obsidian" | "gold";
  sort_order: number;
  is_active: boolean;
}

export interface DeliveryZone {
  id: number;
  name_ar: string;
  fee: number;
  estimated_minutes: number;
  is_active: boolean;
  sort_order: number;
}

export type SiteSettings = {
  store_name: string;
  tagline: string;
  announcement_enabled: string;
  announcement_text: string;
  announcement_bg: string;
  hero_show_logo: string;
  show_promos_section: string;
  show_coupons_section: string;
  show_best_sellers: string;
  show_branches_section: string;
  show_menu_sheets_gallery: string;
  accepting_orders: string;
  pause_message: string;
  instagram_url: string;
  threads_url: string;
  loyalty_note: string;
  student_discount_note: string;
};

export interface OrderItemInput {
  productId: number;
  variantId?: string | null;
  addonIds?: string[];
  quantity: number;
  notes?: string;
}

export interface OrderItemSnapshot {
  productId: number;
  name_ar: string;
  name_fr: string;
  image_url: string;
  variantId: string | null;
  variantLabel: string | null;
  unitBasePrice: number;
  addons: ProductAddon[];
  quantity: number;
  lineTotal: number;
  notes?: string;
}

export type OrderStatus =
  | "pending"
  | "preparing"
  | "ready"
  | "delivering"
  | "completed"
  | "cancelled";

export type OrderType = "delivery" | "pickup" | "dine_in";

export interface Order {
  id: number;
  tracking_code: string;
  branch_id: number;
  branch_name?: string;
  order_type: OrderType;
  table_number: string | null;
  delivery_zone_id: number | null;
  delivery_zone_name: string | null;
  customer_name: string;
  customer_phone: string;
  customer_address: string | null;
  notes: string | null;
  items: OrderItemSnapshot[];
  subtotal: number;
  discount_amount: number;
  delivery_fee: number;
  total: number;
  coupon_code: string | null;
  status: OrderStatus;
  created_at: string;
  updated_at: string;
}

export interface StorefrontPayload {
  settings: SiteSettings;
  branches: Branch[];
  categories: Category[];
  products: Product[];
  promotions: Promotion[];
  publicCoupons: Pick<
    Coupon,
    "id" | "code" | "description_ar" | "discount_type" | "discount_value" | "min_order_amount" | "ends_at"
  >[];
  banners: Banner[];
  deliveryZones: DeliveryZone[];
}
