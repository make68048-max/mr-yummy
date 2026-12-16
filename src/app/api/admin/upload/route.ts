import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";

function getCloudinaryConfig() {
  let cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim() || "";
  let apiKey = process.env.CLOUDINARY_API_KEY?.trim() || "";
  let apiSecret = process.env.CLOUDINARY_API_SECRET?.trim() || "";

  if ((!cloudName || !apiKey || !apiSecret) && process.env.CLOUDINARY_URL) {
    try {
      const parsed = new URL(process.env.CLOUDINARY_URL);
      cloudName = cloudName || parsed.hostname;
      apiKey = apiKey || decodeURIComponent(parsed.username);
      apiSecret = apiSecret || decodeURIComponent(parsed.password);
    } catch {
      // ignore invalid CLOUDINARY_URL
    }
  }

  return { cloudName, apiKey, apiSecret };
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  if (!cloudName || !apiKey || !apiSecret) {
    return NextResponse.json(
      { error: "إعدادات Cloudinary غير مكتملة على الخادم" },
      { status: 500 }
    );
  }

  const formData = await req.formData();
  const file = formData.get("file");
  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "لم يتم إرسال صورة" }, { status: 400 });
  }

  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  if (!allowedTypes.includes(file.type)) {
    return NextResponse.json(
      { error: "يرجى رفع صورة بصيغة JPG أو PNG أو WebP" },
      { status: 400 }
    );
  }
  if (file.size > 5 * 1024 * 1024) {
    return NextResponse.json(
      { error: "حجم الصورة يتجاوز 5 ميغابايت" },
      { status: 400 }
    );
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = "mr-yummy";
  const signaturePayload = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto
    .createHash("sha1")
    .update(signaturePayload)
    .digest("hex");

  const cloudForm = new FormData();
  cloudForm.append("file", file);
  cloudForm.append("api_key", apiKey);
  cloudForm.append("timestamp", String(timestamp));
  cloudForm.append("folder", folder);
  cloudForm.append("signature", signature);

  const cloudRes = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    {
      method: "POST",
      body: cloudForm,
    }
  );

  const cloudData = (await cloudRes.json()) as {
    secure_url?: string;
    public_id?: string;
    error?: { message?: string };
  };

  if (!cloudRes.ok || !cloudData.secure_url) {
    console.error("Cloudinary upload error:", cloudData);
    return NextResponse.json(
      { error: cloudData.error?.message || "تعذر رفع الصورة إلى Cloudinary" },
      { status: 502 }
    );
  }

  return NextResponse.json(
    { url: cloudData.secure_url, publicId: cloudData.public_id },
    { status: 201 }
  );
}
