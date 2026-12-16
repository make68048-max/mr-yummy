import { NextRequest, NextResponse } from "next/server";
import {
  clearFailedAttempts,
  createSessionToken,
  getSessionCookieName,
  isRateLimited,
  recordFailedAttempt,
  verifyPassword,
} from "@/lib/auth";
import { queryOne } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";

    if (isRateLimited(ip)) {
      return NextResponse.json(
        { error: "تم تجاوز عدد المحاولات المسموح بها، حاول لاحقاً" },
        { status: 429 }
      );
    }

    const body = (await req.json()) as {
      username?: string;
      password?: string;
      gateKey?: string;
    };

    const expectedGate = process.env.ADMIN_GATE_KEY?.trim();
    if (expectedGate && String(body.gateKey || "").trim() !== expectedGate) {
      recordFailedAttempt(ip);
      return NextResponse.json(
        { error: "غير مصرح بالوصول إلى بوابة الإدارة" },
        { status: 403 }
      );
    }

    const username = String(body.username || "").trim();
    const password = String(body.password || "");

    const user = await queryOne<{
      id: number;
      username: string;
      name: string;
      password_hash: string;
      role: string;
    }>("SELECT * FROM admin_users WHERE username = $1", [username]);

    if (!user || !verifyPassword(password, user.password_hash)) {
      recordFailedAttempt(ip);
      return NextResponse.json(
        { error: "اسم المستخدم أو كلمة المرور غير صحيحة" },
        { status: 401 }
      );
    }

    clearFailedAttempts(ip);

    const token = createSessionToken({
      userId: Number(user.id),
      username: user.username,
      name: user.name,
      role: user.role,
    });

    const isHttps =
      req.headers.get("x-forwarded-proto") === "https" ||
      req.nextUrl.protocol === "https:";

    const res = NextResponse.json({
      user: {
        id: Number(user.id),
        username: user.username,
        name: user.name,
        role: user.role,
      },
    });
    res.cookies.set(getSessionCookieName(), token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "فشل تسجيل الدخول" }, { status: 400 });
  }
}
