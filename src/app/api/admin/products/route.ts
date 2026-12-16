import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, revalidateStorefront, slugify } from "@/lib/admin-guard";
import { queryOne } from "@/lib/db";

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const body = (await req.json()) as {
    category_id: number;
    name_ar: string;
    name_fr?: string;
    description_ar?: string;
    image_url?: string;
    base_price: number;
    discount_price?: number | null;
    is_available?: boolean;
    is_visible?: boolean;
    is_featured?: boolean;
    badge_text?: string | null;
    variants?: unknown[];
    addons?: unknown[];
    branch_ids?: number[];
  };
  if (!body.name_ar?.trim() || !body.category_id) {
    return NextResponse.json(
      { error: "الاسم والتصنيف مطلوبان" },
      { status: 400 }
    );
  }
  const slug = `${slugify(body.name_fr || body.name_ar)}-${Date.now().toString().slice(-4)}`;
  const row = await queryOne<{ id: number }>(
    `INSERT INTO products (
      category_id, slug, name_ar, name_fr, description_ar, image_url,
      base_price, discount_price, is_available, is_visible, is_featured,
      badge_text, variants_json, addons_json, branch_ids_json, sort_order
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, 99)
    RETURNING id`,
    [
      Number(body.category_id),
      slug,
      body.name_ar.trim(),
      (body.name_fr || body.name_ar).trim(),
      body.description_ar?.trim() || "",
      body.image_url?.trim() || "/images/logo.png",
      Number(body.base_price || 0),
      body.discount_price !== undefined && body.discount_price !== null
        ? Number(body.discount_price)
        : null,
      body.is_available !== false ? 1 : 0,
      body.is_visible !== false ? 1 : 0,
      body.is_featured ? 1 : 0,
      body.badge_text?.trim() || null,
      JSON.stringify(body.variants || []),
      JSON.stringify(body.addons || []),
      JSON.stringify(body.branch_ids || [1, 2]),
    ]
  );
  revalidateStorefront();
  return NextResponse.json({ id: Number(row!.id) }, { status: 201 });
}
