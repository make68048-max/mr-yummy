import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, revalidateStorefront } from "@/lib/admin-guard";
import { withTransaction } from "@/lib/db";
import { getSettingsMap } from "@/lib/storefront";

export async function PUT(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const body = (await req.json()) as Record<string, string>;

  await withTransaction(async (client) => {
    for (const [k, v] of Object.entries(body)) {
      if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") {
        await client.query(
          "INSERT INTO site_settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value",
          [k, String(v)]
        );
      }
    }
  });

  revalidateStorefront();
  return NextResponse.json({ settings: await getSettingsMap() });
}
