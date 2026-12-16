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
    title_ar?: string;
    subtitle_ar?: string;
    badge_text?: string;
    promo_type?: string;
    discount_value?: number;
    bundle_price?: number | null;
    target_category_id?: number | null;
    image_url?: string;
    is_active?: boolean;
    show_on_home?: boolean;
  };
  const existing = await queryOne<Record<string, unknown>>(
    "SELECT * FROM promotions WHERE id = $1",
    [Number(id)]
  );
  if (!existing) {
    return NextResponse.json({ error: "العرض غير موجود" }, { status: 404 });
  }

  await execute(
    `UPDATE promotions SET
      title_ar = $1,
      subtitle_ar = $2,
      badge_text = $3,
      promo_type = $4,
      discount_value = $5,
      bundle_price = $6,
      target_category_id = $7,
      image_url = $8,
      is_active = $9,
      show_on_home = $10
     WHERE id = $11`,
    [
      body.title_ar ?? String(existing.title_ar),
      body.subtitle_ar ?? String(existing.subtitle_ar),
      body.badge_text ?? String(existing.badge_text),
      body.promo_type ?? String(existing.promo_type),
      body.discount_value !== undefined
        ? Number(body.discount_value)
        : Number(existing.discount_value),
      body.bundle_price !== undefined
        ? body.bundle_price
        : (existing.bundle_price as number | null),
      body.target_category_id !== undefined
        ? body.target_category_id
        : (existing.target_category_id as number | null),
      body.image_url ?? String(existing.image_url),
      typeof body.is_active === "boolean"
        ? body.is_active
          ? 1
          : 0
        : Number(existing.is_active),
      typeof body.show_on_home === "boolean"
        ? body.show_on_home
          ? 1
          : 0
        : Number(existing.show_on_home),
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
  await execute("DELETE FROM promotions WHERE id = $1", [Number(id)]);
  revalidateStorefront();
  return NextResponse.json({ ok: true });
}
