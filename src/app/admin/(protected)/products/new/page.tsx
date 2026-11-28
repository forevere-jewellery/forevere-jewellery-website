import { AdminProductForm } from "@/components/admin-product-form";
import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/types/database";
export default async function NewProductPage() {
  const supabase = await createClient();
  const { data } = supabase ? await supabase.from("categories").select("*").order("sort_order") : { data: [] };
  return <AdminProductForm categories={(data ?? []) as Category[]} />;
}
