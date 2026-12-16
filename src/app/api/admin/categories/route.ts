import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, revalidateStorefront, slugify } from "@/lib/admin-guard";
import { queryOne } from "@/lib/db";

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const body = (await req.json()) as {
    name_ar: string;
    name_fr?: string;
    description_ar?: string;
    icon?: string;
    image_url?: string;
    sort_order?: number;
    is_visible?: boolean;
    is_featured?: boolean;
  };
  if (!body.name_ar?.trim()) {
    return NextResponse.json({ error: "اسم التصنيف مطلوب" }, { status: 400 });
  }
  const slug = `${slugify(body.name_fr || body.name_ar)}-${Date.now().toString().slice(-4)}`;
  const row = await queryOne<{ id: number }>(
    `INSERT INTO categories (slug, name_ar, name_fr, description_ar, icon, image_url, sort_order, is_visible, is_featured)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING id`,
    [
      slug,
      body.name_ar.trim(),
      (body.name_fr || body.name_ar).trim(),
      body.description_ar?.trim() || "",
      body.icon || "utensils",
      body.image_url || "/images/logo.png",
      Number(body.sort_order ?? 99),
      body.is_visible !== false ? 1 : 0,
      body.is_featured ? 1 : 0,
    ]
  );
  revalidateStorefront();
  return NextResponse.json({ id: Number(row!.id) }, { status: 201 });
}
