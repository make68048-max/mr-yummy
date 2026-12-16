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
    fee?: number;
    estimated_minutes?: number;
    is_active?: boolean;
  };
  await execute(
    `UPDATE delivery_zones SET
      name_ar = COALESCE($1, name_ar),
      fee = COALESCE($2, fee),
      estimated_minutes = COALESCE($3, estimated_minutes),
      is_active = COALESCE($4, is_active)
     WHERE id = $5`,
    [
      body.name_ar ?? null,
      body.fee !== undefined ? Number(body.fee) : null,
      body.estimated_minutes !== undefined ? Number(body.estimated_minutes) : null,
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
  await execute("DELETE FROM delivery_zones WHERE id = $1", [Number(id)]);
  revalidateStorefront();
  return NextResponse.json({ ok: true });
}
