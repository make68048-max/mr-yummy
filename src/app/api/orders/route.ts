import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { queryOne, withTransaction } from "@/lib/db";
import {
  buildOrderSnapshotAndTotal,
  getSettingsMap,
  mapOrder,
} from "@/lib/storefront";
import type { OrderItemInput, OrderType } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const settings = await getSettingsMap();
    if (settings.accepting_orders !== "1") {
      return NextResponse.json(
        { error: settings.pause_message || "استقبال الطلبات متوقف مؤقتاً" },
        { status: 403 }
      );
    }

    const body = (await req.json()) as {
      branchId?: number;
      orderType?: OrderType;
      tableNumber?: string;
      deliveryZoneId?: number | null;
      customerName?: string;
      customerPhone?: string;
      customerAddress?: string;
      notes?: string;
      couponCode?: string;
      items?: OrderItemInput[];
    };

    const branchId = Number(body.branchId || 1);
    const orderType: OrderType =
      body.orderType === "pickup" || body.orderType === "dine_in"
        ? body.orderType
        : "delivery";
    const customerName = String(body.customerName || "").trim();
    const customerPhone = String(body.customerPhone || "").trim();
    const customerAddress = String(body.customerAddress || "").trim();

    if (!customerName || customerName.length < 2) {
      return NextResponse.json(
        { error: "يرجى إدخال الاسم الكامل" },
        { status: 400 }
      );
    }
    if (!customerPhone || customerPhone.length < 8) {
      return NextResponse.json(
        { error: "يرجى إدخال رقم هاتف صحيح للتواصل" },
        { status: 400 }
      );
    }
    if (orderType === "delivery" && !customerAddress) {
      return NextResponse.json(
        { error: "يرجى إدخال عنوان التوصيل الدقيق في باتنة" },
        { status: 400 }
      );
    }

    const branchRow = await queryOne<Record<string, unknown>>(
      "SELECT * FROM branches WHERE id = $1",
      [branchId]
    );
    if (!branchRow) {
      return NextResponse.json({ error: "الفرع غير موجود" }, { status: 400 });
    }
    if (!branchRow.is_open) {
      return NextResponse.json(
        { error: "هذا الفرع مغلق حالياً لاستقبال الطلبات" },
        { status: 400 }
      );
    }

    const calc = await buildOrderSnapshotAndTotal({
      items: body.items || [],
      branchId,
      orderType,
      deliveryZoneId: body.deliveryZoneId ? Number(body.deliveryZoneId) : null,
      couponCode: body.couponCode || null,
    });

    const randomDigits = crypto.randomInt(1000, 9999);
    const trackingCode = `YUM-${randomDigits}${Date.now().toString().slice(-2)}`;

    const orderId = await withTransaction(async (client) => {
      const res = await client.query<{ id: number }>(
        `INSERT INTO orders (
          tracking_code, branch_id, order_type, table_number, delivery_zone_id, delivery_zone_name,
          customer_name, customer_phone, customer_address, notes,
          items_json, subtotal, discount_amount, delivery_fee, total, coupon_code, status
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, 'pending')
        RETURNING id`,
        [
          trackingCode,
          branchId,
          orderType,
          orderType === "dine_in" ? String(body.tableNumber || "").trim() || null : null,
          calc.deliveryZoneId,
          calc.deliveryZoneName,
          customerName,
          customerPhone,
          orderType === "delivery" ? customerAddress : null,
          String(body.notes || "").trim() || null,
          JSON.stringify(calc.snapshots),
          calc.subtotal,
          calc.discountAmount,
          calc.deliveryFee,
          calc.total,
          calc.appliedCouponCode,
        ]
      );

      if (calc.appliedCouponCode) {
        await client.query(
          "UPDATE coupons SET used_count = used_count + 1 WHERE UPPER(code) = $1",
          [calc.appliedCouponCode]
        );
      }

      return Number(res.rows[0].id);
    });

    const created = await queryOne<Record<string, unknown>>(
      `SELECT o.*, b.name_ar as branch_name
       FROM orders o LEFT JOIN branches b ON b.id = o.branch_id
       WHERE o.id = $1`,
      [orderId]
    );

    return NextResponse.json({ order: mapOrder(created!) }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "تعذر إرسال الطلب، حاول مرة أخرى";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
