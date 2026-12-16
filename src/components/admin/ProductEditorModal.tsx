"use client";

import React, { useState } from "react";
import { Plus, Trash2, Upload, X } from "lucide-react";
import type {
  Branch,
  Category,
  Product,
  ProductAddon,
  ProductVariant,
} from "@/lib/types";

interface ProductEditorModalProps {
  product: Product | null;
  categories: Category[];
  branches: Branch[];
  onClose: () => void;
  onSaved: () => void;
}

export function ProductEditorModal({
  product,
  categories,
  branches,
  onClose,
  onSaved,
}: ProductEditorModalProps) {
  const [categoryId, setCategoryId] = useState<number>(
    product?.category_id || categories[0]?.id || 1
  );
  const [nameAr, setNameAr] = useState(product?.name_ar || "");
  const [nameFr, setNameFr] = useState(product?.name_fr || "");
  const [descriptionAr, setDescriptionAr] = useState(
    product?.description_ar || ""
  );
  const [imageUrl, setImageUrl] = useState(
    product?.image_url || "/images/logo.png"
  );
  const [basePrice, setBasePrice] = useState(String(product?.base_price ?? 500));
  const [discountPrice, setDiscountPrice] = useState(
    product?.discount_price != null ? String(product.discount_price) : ""
  );
  const [badgeText, setBadgeText] = useState(product?.badge_text || "");
  const [isAvailable, setIsAvailable] = useState(
    product ? product.is_available : true
  );
  const [isVisible, setIsVisible] = useState(
    product ? product.is_visible : true
  );
  const [isFeatured, setIsFeatured] = useState(
    product ? product.is_featured : false
  );
  const [branchIds, setBranchIds] = useState<number[]>(
    product?.branch_ids?.length ? product.branch_ids : branches.map((b) => b.id)
  );
  const [variants, setVariants] = useState<ProductVariant[]>(
    product?.variants || []
  );
  const [addons, setAddons] = useState<ProductAddon[]>(product?.addons || []);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.url) {
        setImageUrl(data.url);
      } else {
        setError(data.error || "فشل رفع الصورة");
      }
    } catch {
      setError("فشل رفع الصورة");
    } finally {
      setUploading(false);
    }
  };

  const toggleBranch = (id: number) => {
    setBranchIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const parsedDiscount =
        discountPrice.trim() === "" ? null : Number(discountPrice);
      const payload = {
        category_id: categoryId,
        name_ar: nameAr,
        name_fr: nameFr || nameAr,
        description_ar: descriptionAr,
        image_url: imageUrl,
        base_price: Number(basePrice || 0),
        discount_price: parsedDiscount,
        clear_discount: parsedDiscount === null,
        badge_text: badgeText.trim() || null,
        is_available: isAvailable,
        is_visible: isVisible,
        is_featured: isFeatured,
        branch_ids: branchIds,
        variants,
        addons,
      };
      const res = await fetch(
        product ? `/api/admin/products/${product.id}` : "/api/admin/products",
        {
          method: product ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "تعذر حفظ المنتج");
        return;
      }
      onSaved();
      onClose();
    } catch {
      setError("تعذر الاتصال بالخادم");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between border-b border-gray-200 pb-3">
          <h3 className="font-display text-xl font-black">
            {product ? "تعديل المنتج" : "إضافة منتج جديد"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 hover:bg-gray-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-extrabold">
                الاسم بالعربية *
              </label>
              <input
                required
                type="text"
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm font-bold outline-none focus:border-[#E63218]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-extrabold">
                الاسم بالفرنسية / الإنجليزية
              </label>
              <input
                type="text"
                dir="ltr"
                value={nameFr}
                onChange={(e) => setNameFr(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-left text-sm font-bold outline-none focus:border-[#E63218]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-extrabold">
                التصنيف
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm font-bold"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name_ar}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-extrabold">
                السعر الأساسي (دج) *
              </label>
              <input
                required
                type="number"
                min={0}
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
                className="tabular-nums w-full rounded-xl border border-gray-300 px-3 py-2 text-sm font-bold"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-extrabold text-[#E63218]">
                سعر التخفيض (اختياري)
              </label>
              <input
                type="number"
                min={0}
                value={discountPrice}
                onChange={(e) => setDiscountPrice(e.target.value)}
                placeholder="اتركه فارغاً بدون خصم"
                className="tabular-nums w-full rounded-xl border border-gray-300 px-3 py-2 text-sm font-bold"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-extrabold">
              وصف المكونات
            </label>
            <textarea
              rows={2}
              value={descriptionAr}
              onChange={(e) => setDescriptionAr(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-extrabold">
                رابط الصورة أو رفع صورة جديدة
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  dir="ltr"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="flex-1 rounded-xl border border-gray-300 px-3 py-2 text-left text-xs"
                />
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#121214] px-3 py-2 text-xs font-bold text-white hover:bg-[#E63218]">
                  <Upload className="h-3.5 w-3.5" />
                  {uploading ? "..." : "رفع"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-extrabold">
                شارة مميزة (Badge)
              </label>
              <input
                type="text"
                value={badgeText}
                onChange={(e) => setBadgeText(e.target.value)}
                placeholder="مثال: الأكثر طلباً، جديد، سيجنيتشر"
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Toggles */}
          <div className="flex flex-wrap gap-4 rounded-2xl bg-[#FFF8F5] p-3 text-xs font-bold">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isVisible}
                onChange={(e) => setIsVisible(e.target.checked)}
              />
              معروض للزبائن
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
              />
              متوفر للطلب
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              في قسم الأكثر طلباً
            </label>
          </div>

          {/* Branches */}
          <div>
            <p className="mb-1.5 text-xs font-extrabold">متاح في الفروع:</p>
            <div className="flex flex-wrap gap-3">
              {branches.map((b) => (
                <label
                  key={b.id}
                  className="flex items-center gap-1.5 rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-bold"
                >
                  <input
                    type="checkbox"
                    checked={branchIds.includes(b.id)}
                    onChange={() => toggleBranch(b.id)}
                  />
                  {b.name_ar}
                </label>
              ))}
            </div>
          </div>

          {/* Variants */}
          <div className="rounded-2xl border border-gray-200 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-extrabold">
                الأحجام / الخيارات (مثل L, XL, XXL أو Simple, Double)
              </span>
              <button
                type="button"
                onClick={() =>
                  setVariants((prev) => [
                    ...prev,
                    {
                      id: `v-${Date.now()}`,
                      label_ar: "حجم جديد",
                      price: Number(basePrice || 500),
                    },
                  ])
                }
                className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-2.5 py-1 text-xs font-bold hover:bg-[#FACC15]"
              >
                <Plus className="h-3.5 w-3.5" /> إضافة خيار
              </button>
            </div>
            <div className="space-y-2">
              {variants.map((v, idx) => (
                <div key={v.id} className="flex gap-2">
                  <input
                    type="text"
                    value={v.label_ar}
                    onChange={(e) => {
                      const copy = [...variants];
                      copy[idx] = { ...v, label_ar: e.target.value };
                      setVariants(copy);
                    }}
                    placeholder="اسم الحجم"
                    className="flex-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    value={v.price}
                    onChange={(e) => {
                      const copy = [...variants];
                      copy[idx] = { ...v, price: Number(e.target.value) };
                      setVariants(copy);
                    }}
                    className="tabular-nums w-28 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-bold"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setVariants((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Addons */}
          <div className="rounded-2xl border border-gray-200 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-extrabold">الإضافات الاختيارية</span>
              <button
                type="button"
                onClick={() =>
                  setAddons((prev) => [
                    ...prev,
                    { id: `a-${Date.now()}`, name_ar: "إضافة جديدة", price: 50 },
                  ])
                }
                className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-2.5 py-1 text-xs font-bold hover:bg-[#FACC15]"
              >
                <Plus className="h-3.5 w-3.5" /> إضافة عنصر
              </button>
            </div>
            <div className="space-y-2">
              {addons.map((a, idx) => (
                <div key={a.id} className="flex gap-2">
                  <input
                    type="text"
                    value={a.name_ar}
                    onChange={(e) => {
                      const copy = [...addons];
                      copy[idx] = { ...a, name_ar: e.target.value };
                      setAddons(copy);
                    }}
                    className="flex-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    value={a.price}
                    onChange={(e) => {
                      const copy = [...addons];
                      copy[idx] = { ...a, price: Number(e.target.value) };
                      setAddons(copy);
                    }}
                    className="tabular-nums w-28 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-bold"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setAddons((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 p-2.5 text-xs font-bold text-[#DC2626]">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-gray-300 px-4 py-2.5 text-xs font-bold"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="yummy-btn-primary rounded-full px-6 py-2.5 text-xs font-bold"
            >
              {saving ? "جاري الحفظ..." : "حفظ التغييرات"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
