import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, revalidateStorefront } from "@/lib/admin-guard";
import { queryOne } from "@/lib/db";

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const body = (await req.json()) as {
    title_ar: string;
    subtitle_ar?: string;
    cta_text_ar?: string;
    cta_link?: string;
    image_url?: string;
    badge_text?: string;
    theme_style?: "crimson" | "obsidian" | "gold";
    is_active?: boolean;
  };
  if (!body.title_ar?.trim()) {
    return NextResponse.json({ error: "عنوان البنر مطلوب" }, { status: 400 });
  }
  const row = await queryOne<{ id: number }>(
    `INSERT INTO banners (title_ar, subtitle_ar, cta_text_ar, cta_link, image_url, badge_text, theme_style, sort_order, is_active)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 10, $8)
     RETURNING id`,
    [
      body.title_ar.trim(),
      body.subtitle_ar?.trim() || "",
      body.cta_text_ar?.trim() || "اطلب الآن",
      body.cta_link?.trim() || "#menu",
      body.image_url?.trim() || "/images/food/hero-feast.jpg",
      body.badge_text?.trim() || "Fresh & Tasty",
      body.theme_style || "crimson",
      body.is_active !== false ? 1 : 0,
    ]
  );
  revalidateStorefront();
  return NextResponse.json({ id: Number(row!.id) }, { status: 201 });
}
