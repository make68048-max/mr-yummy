import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getAdminSession, type AdminSessionPayload } from "./auth";

export function revalidateStorefront(): void {
  try {
    revalidatePath("/");
    revalidatePath("/yummy-portal-b05");
    revalidatePath("/api/storefront");
  } catch {
    // ignore outside request context
  }
}

export async function requireAdmin(): Promise<
  { session: AdminSessionPayload; error?: never } | { session?: never; error: NextResponse }
> {
  const session = await getAdminSession();
  if (!session) {
    return {
      error: NextResponse.json(
        { error: "غير مصرح — يرجى تسجيل الدخول كأدمن" },
        { status: 401 }
      ),
    };
  }
  return { session };
}

export function slugify(text: string): string {
  const base = text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || `item-${Date.now()}`;
}
