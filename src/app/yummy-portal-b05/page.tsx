import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { getAllAdminData } from "@/lib/storefront";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { AdminLogin } from "@/components/admin/AdminLogin";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mr. Yummy Portal",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function ProtectedAdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getAdminSession();
  if (session) {
    const data = await getAllAdminData();
    return <AdminDashboard initialData={data} adminName={session.name} />;
  }

  const resolved = await searchParams;
  const providedKey = typeof resolved.key === "string" ? resolved.key.trim() : "";
  const expectedKey = process.env.ADMIN_GATE_KEY?.trim();

  if (!expectedKey || !providedKey || providedKey !== expectedKey) {
    notFound();
  }

  return <AdminLogin gateKey={providedKey} />;
}
