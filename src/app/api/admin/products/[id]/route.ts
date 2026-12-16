import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, revalidateStorefront } from "@/lib/admin-guard";
import { execute, queryOne } from "@/lib/db";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const { id } = await context.params;
  const body = (await req.json()) as {
    category_id?: number;
    name_ar?: string;
    name_fr?: string;
    description_ar?: string;
    image_url?: string;
    base_price?: number;
    discount_price?: number | null;
    clear_discount?: boolean;
    is_available?: boolean;
    is_visible?: boolean;
    is_featured?: boolean;
    badge_text?: string | null;
    variants?: unknown[];
    addons?: unknown[];
    branch_ids?: number[];
  };
  const existing = await queryOne<Record<string, unknown>>(
    "SELECT * FROM products WHERE id = $1",
    [Number(id)]
  );
  if (!existing) {
    return NextResponse.json({ error: "المنتج غير موجود" }, { status: 404 });
  }

  const nextDiscountPrice = body.clear_discount
    ? null
    : body.discount_price !== undefined
      ? body.discount_price
      : (existing.discount_price as number | null);

  const nextBadge =
    body.badge_text !== undefined
      ? body.badge_text?.trim() || null
      : (existing.badge_text as string | null);

  await execute(
    `UPDATE products SET
      category_id = $1,
      name_ar = $2,
      name_fr = $3,
      description_ar = $4,
      image_url = $5,
      base_price = $6,
      discount_price = $7,
      is_available = $8,
      is_visible = $9,
      is_featured = $10,
      badge_text = $11,
      variants_json = $12,
      addons_json = $13,
      branch_ids_json = $14
     WHERE id = $15`,
    [
      body.category_id !== undefined
        ? Number(body.category_id)
        : Number(existing.category_id),
      body.name_ar ?? String(existing.name_ar),
      body.name_fr ?? String(existing.name_fr),
      body.description_ar ?? String(existing.description_ar),
      body.image_url ?? String(existing.image_url),
      body.base_price !== undefined
        ? Number(body.base_price)
        : Number(existing.base_price),
      nextDiscountPrice,
      typeof body.is_available === "boolean"
        ? body.is_available
          ? 1
          : 0
        : Number(existing.is_available),
      typeof body.is_visible === "boolean"
        ? body.is_visible
          ? 1
          : 0
        : Number(existing.is_visible),
      typeof body.is_featured === "boolean"
        ? body.is_featured
          ? 1
          : 0
        : Number(existing.is_featured),
      nextBadge,
      body.variants ? JSON.stringify(body.variants) : String(existing.variants_json),
      body.addons ? JSON.stringify(body.addons) : String(existing.addons_json),
      body.branch_ids
        ? JSON.stringify(body.branch_ids)
        : String(existing.branch_ids_json),
      Number(id),
    ]
  );
  revalidateStorefront();
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const { id } = await context.params;
  await execute("DELETE FROM products WHERE id = $1", [Number(id)]);
  revalidateStorefront();
  return NextResponse.json({ ok: true });
}
