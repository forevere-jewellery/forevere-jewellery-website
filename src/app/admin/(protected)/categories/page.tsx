import { AdminCategoryManager } from "@/components/admin-category-manager";
import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/types/database";
export default async function AdminCategoriesPage() {
  const supabase = await createClient();
  const { data } = supabase ? await supabase.from("categories").select("*").order("sort_order") : { data: [] };
  return <><p className="admin-page-intro">CATALOGUE</p><h1 className="admin-page-title">Categories</h1><p className="admin-page-intro">Group your jewellery into collections customers can explore.</p><AdminCategoryManager initial={(data ?? []) as Category[]} /></>;
}
