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
    address_ar?: string;
    address_fr?: string;
    maps_url?: string;
    weekday_hours?: string;
    friday_hours?: string;
    phones?: string[];
    is_open?: boolean;
    delivery_enabled?: boolean;
    pickup_enabled?: boolean;
    dine_in_enabled?: boolean;
  };
  await execute(
    `UPDATE branches SET
      name_ar = COALESCE($1, name_ar),
      name_fr = COALESCE($2, name_fr),
      address_ar = COALESCE($3, address_ar),
      address_fr = COALESCE($4, address_fr),
      maps_url = COALESCE($5, maps_url),
      weekday_hours = COALESCE($6, weekday_hours),
      friday_hours = COALESCE($7, friday_hours),
      phones_json = COALESCE($8, phones_json),
      is_open = COALESCE($9, is_open),
      delivery_enabled = COALESCE($10, delivery_enabled),
      pickup_enabled = COALESCE($11, pickup_enabled),
      dine_in_enabled = COALESCE($12, dine_in_enabled)
     WHERE id = $13`,
    [
      body.name_ar ?? null,
      body.name_fr ?? null,
      body.address_ar ?? null,
      body.address_fr ?? null,
      body.maps_url ?? null,
      body.weekday_hours ?? null,
      body.friday_hours ?? null,
      body.phones ? JSON.stringify(body.phones) : null,
      typeof body.is_open === "boolean" ? (body.is_open ? 1 : 0) : null,
      typeof body.delivery_enabled === "boolean" ? (body.delivery_enabled ? 1 : 0) : null,
      typeof body.pickup_enabled === "boolean" ? (body.pickup_enabled ? 1 : 0) : null,
      typeof body.dine_in_enabled === "boolean" ? (body.dine_in_enabled ? 1 : 0) : null,
      Number(id),
    ]
  );
  revalidateStorefront();
  return NextResponse.json({ ok: true });
}
