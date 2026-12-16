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
    name_ar?: string;
    name_fr?: string;
    description_ar?: string;
    image_url?: string;
    sort_order?: number;
    is_visible?: boolean;
    is_featured?: boolean;
  };
  await execute(
    `UPDATE categories SET
      name_ar = COALESCE($1, name_ar),
      name_fr = COALESCE($2, name_fr),
      description_ar = COALESCE($3, description_ar),
      image_url = COALESCE($4, image_url),
      sort_order = COALESCE($5, sort_order),
      is_visible = COALESCE($6, is_visible),
      is_featured = COALESCE($7, is_featured)
     WHERE id = $8`,
    [
      body.name_ar ?? null,
      body.name_fr ?? null,
      body.description_ar ?? null,
      body.image_url ?? null,
      body.sort_order !== undefined ? Number(body.sort_order) : null,
      typeof body.is_visible === "boolean" ? (body.is_visible ? 1 : 0) : null,
      typeof body.is_featured === "boolean" ? (body.is_featured ? 1 : 0) : null,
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
  await execute("DELETE FROM categories WHERE id = $1", [Number(id)]);
  revalidateStorefront();
  return NextResponse.json({ ok: true });
}
