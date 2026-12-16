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
    code?: string;
    description_ar?: string;
    discount_type?: string;
    discount_value?: number;
    min_order_amount?: number;
    max_discount_amount?: number | null;
    usage_limit?: number | null;
    branch_id?: number | null;
    is_active?: boolean;
  };
  const existing = await queryOne<Record<string, unknown>>(
    "SELECT * FROM coupons WHERE id = $1",
    [Number(id)]
  );
  if (!existing) {
    return NextResponse.json({ error: "الكوبون غير موجود" }, { status: 404 });
  }

  await execute(
    `UPDATE coupons SET
      code = $1,
      description_ar = $2,
      discount_type = $3,
      discount_value = $4,
      min_order_amount = $5,
      max_discount_amount = $6,
      usage_limit = $7,
      branch_id = $8,
      is_active = $9
     WHERE id = $10`,
    [
      body.code ? body.code.trim().toUpperCase() : String(existing.code),
      body.description_ar ?? String(existing.description_ar),
      body.discount_type ?? String(existing.discount_type),
      body.discount_value !== undefined
        ? Number(body.discount_value)
        : Number(existing.discount_value),
      body.min_order_amount !== undefined
        ? Number(body.min_order_amount)
        : Number(existing.min_order_amount),
      body.max_discount_amount !== undefined
        ? body.max_discount_amount
        : (existing.max_discount_amount as number | null),
      body.usage_limit !== undefined
        ? body.usage_limit
        : (existing.usage_limit as number | null),
      body.branch_id !== undefined
        ? body.branch_id
        : (existing.branch_id as number | null),
      typeof body.is_active === "boolean"
        ? body.is_active
          ? 1
          : 0
        : Number(existing.is_active),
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
  await execute("DELETE FROM coupons WHERE id = $1", [Number(id)]);
  revalidateStorefront();
  return NextResponse.json({ ok: true });
}
