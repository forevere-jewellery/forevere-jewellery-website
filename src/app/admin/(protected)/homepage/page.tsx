import { AdminHomepageForm } from "@/components/admin-homepage-form";
import { createClient } from "@/lib/supabase/server";
import type { HomepageContent } from "@/types/database";
export default async function AdminHomepagePage() {
  const supabase = await createClient();
  const { data } = supabase ? await supabase.from("homepage_content").select("*").eq("singleton", true).maybeSingle() : { data: null };
  return <><p className="admin-page-intro">STOREFRONT</p><h1 className="admin-page-title">Homepage content</h1><p className="admin-page-intro">Keep your storefront feeling like you.</p><AdminHomepageForm initial={(data as HomepageContent | null) ?? null} /></>;
}
