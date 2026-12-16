import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, revalidateStorefront } from "@/lib/admin-guard";
import { queryOne } from "@/lib/db";

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const body = (await req.json()) as {
    code: string;
    description_ar?: string;
    discount_type?: "percentage" | "fixed" | "free_delivery";
    discount_value?: number;
    min_order_amount?: number;
    max_discount_amount?: number | null;
    usage_limit?: number | null;
    branch_id?: number | null;
    ends_at?: string | null;
    is_active?: boolean;
  };
  const code = String(body.code || "").trim().toUpperCase();
  if (!code) {
    return NextResponse.json({ error: "كود الكوبون مطلوب" }, { status: 400 });
  }
  try {
    const row = await queryOne<{ id: number }>(
      `INSERT INTO coupons (
        code, description_ar, discount_type, discount_value, min_order_amount,
        max_discount_amount, usage_limit, branch_id, ends_at, is_active
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING id`,
      [
        code,
        body.description_ar?.trim() || "",
        body.discount_type || "percentage",
        Number(body.discount_value || 0),
        Number(body.min_order_amount || 0),
        body.max_discount_amount ?? null,
        body.usage_limit ?? null,
        body.branch_id ?? null,
        body.ends_at || null,
        body.is_active !== false ? 1 : 0,
      ]
    );
    revalidateStorefront();
    return NextResponse.json({ id: Number(row!.id) }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "كود الكوبون مستخدم مسبقاً" },
      { status: 400 }
    );
  }
}
