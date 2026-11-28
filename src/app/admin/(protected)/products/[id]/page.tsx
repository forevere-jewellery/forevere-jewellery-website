import { notFound } from "next/navigation";
import { AdminProductForm } from "@/components/admin-product-form";
import { createClient } from "@/lib/supabase/server";
import type { Category, Product } from "@/types/database";
export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  if (!supabase) notFound();
  const [productResult, categoryResult] = await Promise.all([
    supabase.from("products").select("*").eq("id", id).maybeSingle(),
    supabase.from("categories").select("*").order("sort_order"),
  ]);
  if (!productResult.data) notFound();
  return <AdminProductForm product={productResult.data as Product} categories={(categoryResult.data ?? []) as Category[]} />;
}
