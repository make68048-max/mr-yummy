import { NextResponse } from "next/server";
import { getStorefrontData } from "@/lib/storefront";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getStorefrontData();
    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("Storefront API error:", err);
    return NextResponse.json(
      { error: "تعذر تحميل بيانات المتجر" },
      { status: 500 }
    );
  }
}
