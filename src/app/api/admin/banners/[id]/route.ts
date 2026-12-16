import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, revalidateStorefront } from "@/lib/admin-guard";
import { execute } from "@/lib/db";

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
    cta_text_ar?: string;
    cta_link?: string;
    image_url?: string;
    badge_text?: string;
    theme_style?: string;
    is_active?: boolean;
  };
  await execute(
    `UPDATE banners SET
      title_ar = COALESCE($1, title_ar),
      subtitle_ar = COALESCE($2, subtitle_ar),
      cta_text_ar = COALESCE($3, cta_text_ar),
      cta_link = COALESCE($4, cta_link),
      image_url = COALESCE($5, image_url),
      badge_text = COALESCE($6, badge_text),
      theme_style = COALESCE($7, theme_style),
      is_active = COALESCE($8, is_active)
     WHERE id = $9`,
    [
      body.title_ar ?? null,
      body.subtitle_ar ?? null,
      body.cta_text_ar ?? null,
      body.cta_link ?? null,
      body.image_url ?? null,
      body.badge_text ?? null,
      body.theme_style ?? null,
      typeof body.is_active === "boolean" ? (body.is_active ? 1 : 0) : null,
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
  await execute("DELETE FROM banners WHERE id = $1", [Number(id)]);
  revalidateStorefront();
  return NextResponse.json({ ok: true });
}
