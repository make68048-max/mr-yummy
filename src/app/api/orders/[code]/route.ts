import { NextRequest, NextResponse } from "next/server";
import { queryOne } from "@/lib/db";
import { mapOrder } from "@/lib/storefront";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const row = await queryOne<Record<string, unknown>>(
    `SELECT o.*, b.name_ar as branch_name
     FROM orders o LEFT JOIN branches b ON b.id = o.branch_id
     WHERE UPPER(o.tracking_code) = $1`,
    [code.trim().toUpperCase()]
  );

  if (!row) {
    return NextResponse.json({ error: "الطلب غير موجود" }, { status: 404 });
  }
  return NextResponse.json(
    { order: mapOrder(row) },
    { headers: { "Cache-Control": "no-store" } }
  );
}
