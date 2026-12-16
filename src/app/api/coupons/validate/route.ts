import { NextRequest, NextResponse } from "next/server";
import { validateCouponForOrder } from "@/lib/storefront";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      code?: string;
      subtotal?: number;
      deliveryFee?: number;
      branchId?: number;
    };
    const result = await validateCouponForOrder({
      code: String(body.code || ""),
      subtotal: Number(body.subtotal || 0),
      deliveryFee: Number(body.deliveryFee || 0),
      branchId: body.branchId ? Number(body.branchId) : undefined,
    });
    if (!result.valid) {
      return NextResponse.json(
        { valid: false, error: result.error },
        { status: 400 }
      );
    }
    return NextResponse.json({
      valid: true,
      code: result.coupon!.code,
      description_ar: result.coupon!.description_ar,
      discount_type: result.coupon!.discount_type,
      discountAmount: result.discountAmount,
      effectiveDeliveryFee: result.effectiveDeliveryFee,
    });
  } catch {
    return NextResponse.json(
      { valid: false, error: "خطأ في التحقق من الكوبون" },
      { status: 400 }
    );
  }
}
