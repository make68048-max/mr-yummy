import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, revalidateStorefront } from "@/lib/admin-guard";
import { queryOne } from "@/lib/db";

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const body = (await req.json()) as {
    name_ar: string;
    fee?: number;
    estimated_minutes?: number;
  };
  if (!body.name_ar?.trim()) {
    return NextResponse.json({ error: "اسم المنطقة مطلوب" }, { status: 400 });
  }
  const row = await queryOne<{ id: number }>(
    "INSERT INTO delivery_zones (name_ar, fee, estimated_minutes, is_active, sort_order) VALUES ($1, $2, $3, 1, 99) RETURNING id",
    [
      body.name_ar.trim(),
      Number(body.fee || 0),
      Number(body.estimated_minutes || 30),
    ]
  );
  revalidateStorefront();
  return NextResponse.json({ id: Number(row!.id) }, { status: 201 });
}
