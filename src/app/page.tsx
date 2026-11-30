import { Storefront } from "@/components/storefront";
import { createClient } from "@/lib/supabase/server";
import { hasVerifiedGoogleIdentity } from "@/lib/supabase/require-google-user";
import type { StoreCategory, StoreProduct } from "@/components/storefront";
import { demoCategories, demoProducts } from "@/lib/mock-catalogue";

export default async function Home() {
  const supabase = await createClient();
  if (!supabase && process.env.NODE_ENV === "development") {
    return <Storefront products={demoProducts} categories={demoCategories} signedIn={false} demoMode />;
  }
  const [productResult, categoryResult, contentResult, userResult] = supabase ? await Promise.all([
    supabase.from("products").select("id,slug,name,description,price,discount_percent,stock_quantity,images,is_featured,categories(name)").eq("is_active", true).order("created_at", { ascending: false }).limit(8),
    supabase.from("categories").select("id,slug,name,image_url,sort_order").order("sort_order"),
    supabase.from("homepage_content").select("hero_image,hero_headline,hero_subheadline,about_us_text").eq("singleton", true).maybeSingle(),
    supabase.auth.getUser(),
  ]) : [{ data: [], error: null }, { data: [], error: null }, { data: null, error: null }, { data: { user: null }, error: null }];

  if (process.env.NODE_ENV === "development" && (!productResult.data?.length || !categoryResult.data?.length)) {
    return <Storefront products={demoProducts} categories={demoCategories} signedIn={hasVerifiedGoogleIdentity(userResult.data?.user ?? null)} demoMode />;
  }

  const rows = (productResult.data ?? []) as unknown as Array<Omit<StoreProduct, "kind"> & { categories: { name: string } | { name: string }[] | null }>;
  const products: StoreProduct[] = rows.map((product) => ({
    ...product,
    kind: Array.isArray(product.categories) ? product.categories[0]?.name ?? "Jewellery" : product.categories?.name ?? "Jewellery",
    images: product.images ?? [],
  }));
  return <Storefront products={products} categories={(categoryResult.data ?? []) as StoreCategory[]} heroImage={contentResult.data?.hero_image} heroHeadline={contentResult.data?.hero_headline} heroSubheadline={contentResult.data?.hero_subheadline} aboutText={contentResult.data?.about_us_text} signedIn={hasVerifiedGoogleIdentity(userResult.data?.user ?? null)} demoMode={false} />;
}
