import { notFound } from "next/navigation";
import { CatalogGrid } from "@/components/catalog-grid";
import { SiteFrame } from "@/components/site-frame";
import { createClient } from "@/lib/supabase/server";
import { createCatalogueReadClient } from "@/lib/supabase/catalogue";
import { hasVerifiedGoogleIdentity } from "@/lib/supabase/require-google-user";
import type { Product } from "@/types/database";
import { demoCategories, demoProducts } from "@/lib/mock-catalogue";
export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [catalogue, supabase] = await Promise.all([createCatalogueReadClient(), createClient()]);
  if (!catalogue && process.env.NODE_ENV === "development") {
    const category = demoCategories.find((item) => item.slug === slug); if (!category) notFound();
    const products = demoProducts.filter((product) => product.kind === category.name).map((product, index) => ({
      ...product, category_id: category.id, video_url: null, created_at: `2026-01-${String(index + 1).padStart(2, "0")}T00:00:00.000Z`, updated_at: "2026-01-01T00:00:00.000Z", categories: { name: category.name },
    }));
    return <SiteFrame signedIn={false}><div className="demo-notice" role="note">SAMPLE CATALOGUE · Demo pieces for preview; connect Supabase to manage live products.</div><CatalogGrid title={category.name} description="A little preview of the pieces in this collection." products={products as unknown as Product[]} /></SiteFrame>;
  }
  if (!catalogue) notFound();
  const { data: category } = await catalogue.from("categories").select("id,name,description").eq("slug", slug).maybeSingle();
  if (!category && process.env.NODE_ENV === "development") {
    const demoCategory = demoCategories.find((item) => item.slug === slug); if (!demoCategory) notFound();
    const products = demoProducts.filter((product) => product.kind === demoCategory.name).map((product, index) => ({
      ...product, category_id: demoCategory.id, video_url: null, created_at: `2026-01-${String(index + 1).padStart(2, "0")}T00:00:00.000Z`, updated_at: "2026-01-01T00:00:00.000Z", categories: { name: demoCategory.name },
    }));
    return <SiteFrame signedIn={false}><div className="demo-notice" role="note">SAMPLE CATALOGUE · Demo pieces for preview; connect Supabase to manage live products.</div><CatalogGrid title={demoCategory.name} description="A little preview of the pieces in this collection." products={products as unknown as Product[]} /></SiteFrame>;
  }
  if (!category) notFound();
  const [{ data }, { data: auth }] = await Promise.all([
    catalogue.from("products").select("*, categories(name)").eq("category_id", category.id).eq("is_active", true).order("created_at", { ascending: false }),
    supabase ? supabase.auth.getUser() : Promise.resolve({ data: { user: null }, error: null }),
  ]);
  const categoryProducts = data ?? [];
  if (process.env.NODE_ENV === "development" && categoryProducts.length === 0) {
    const demoCategory = demoCategories.find((item) => item.slug === slug);
    if (demoCategory) {
      const fallback = demoProducts.filter((product) => product.kind === demoCategory.name).map((product, index) => ({ ...product, category_id: demoCategory.id, video_url: null, created_at: `2026-01-${String(index + 1).padStart(2, "0")}T00:00:00.000Z`, updated_at: "2026-01-01T00:00:00.000Z", categories: { name: demoCategory.name } }));
      return <SiteFrame signedIn={hasVerifiedGoogleIdentity(auth.user)}><div className="demo-notice" role="note">SAMPLE CATALOGUE · Demo pieces for preview; connect Supabase to manage live products.</div><CatalogGrid title={demoCategory.name} description="A little preview of the pieces in this collection." products={fallback as unknown as Product[]} /></SiteFrame>;
    }
  }
  return <SiteFrame signedIn={hasVerifiedGoogleIdentity(auth.user)}><CatalogGrid title={category.name} description={category.description} products={categoryProducts as unknown as Product[]} /></SiteFrame>;
}
