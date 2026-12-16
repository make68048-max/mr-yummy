import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, revalidateStorefront } from "@/lib/admin-guard";
import { queryOne } from "@/lib/db";

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const body = (await req.json()) as {
    title_ar: string;
    subtitle_ar?: string;
    badge_text?: string;
    promo_type?: "percentage" | "fixed" | "bundle";
    discount_value?: number;
    bundle_price?: number | null;
    target_category_id?: number | null;
    image_url?: string;
    starts_at?: string | null;
    ends_at?: string | null;
    is_active?: boolean;
    show_on_home?: boolean;
  };
  if (!body.title_ar?.trim()) {
    return NextResponse.json({ error: "عنوان العرض مطلوب" }, { status: 400 });
  }
  const row = await queryOne<{ id: number }>(
    `INSERT INTO promotions (
      title_ar, subtitle_ar, badge_text, promo_type, discount_value, bundle_price,
      target_category_id, target_product_ids_json, image_url, starts_at, ends_at,
      is_active, show_on_home, sort_order
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, '[]', $8, $9, $10, $11, $12, 10)
    RETURNING id`,
    [
      body.title_ar.trim(),
      body.subtitle_ar?.trim() || "",
      body.badge_text?.trim() || "عرض خاص",
      body.promo_type || "percentage",
      Number(body.discount_value || 0),
      body.bundle_price ?? null,
      body.target_category_id ?? null,
      body.image_url?.trim() || "/images/food/broasted-chicken.jpg",
      body.starts_at || null,
      body.ends_at || null,
      body.is_active !== false ? 1 : 0,
      body.show_on_home !== false ? 1 : 0,
    ]
  );
  revalidateStorefront();
  return NextResponse.json({ id: Number(row!.id) }, { status: 201 });
}
