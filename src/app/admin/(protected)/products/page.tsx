import { AdminProductList } from "@/components/admin-product-list";
import { createClient } from "@/lib/supabase/server";
import type { Product } from "@/types/database";

export default async function AdminProductsPage() {
  const supabase = await createClient();
  const { data } = supabase ? await supabase.from("products").select("*, categories(name)").order("created_at", { ascending: false }) : { data: [] };
  return <><p className="admin-page-intro">CATALOGUE</p><h1 className="admin-page-title">Products</h1><p className="admin-page-intro">Manage the pieces available in your store.</p><AdminProductList products={(data ?? []) as unknown as (Product & { categories: { name: string } | null })[]} /></>;
}
