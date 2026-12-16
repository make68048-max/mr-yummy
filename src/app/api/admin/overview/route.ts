import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { getAllAdminData } from "@/lib/storefront";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  return NextResponse.json(await getAllAdminData(), {
    headers: { "Cache-Control": "no-store" },
  });
}
