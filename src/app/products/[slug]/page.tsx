import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/product-detail";
import { SiteFrame } from "@/components/site-frame";
import { createClient } from "@/lib/supabase/server";
import { createCatalogueReadClient } from "@/lib/supabase/catalogue";
import { hasVerifiedGoogleIdentity } from "@/lib/supabase/require-google-user";
import type { Product, Review } from "@/types/database";
import { findDemoProduct } from "@/lib/mock-catalogue";
export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [catalogue, supabase] = await Promise.all([createCatalogueReadClient(), createClient()]);
  if (!catalogue && process.env.NODE_ENV === "development") {
    const product = findDemoProduct(slug); if (!product) notFound();
    return <SiteFrame signedIn={false}><div className="demo-notice" role="note">SAMPLE ITEM · Demonstration content only; ordering becomes available after Supabase is connected.</div><ProductDetail product={product} reviews={[]} signedIn={false} /></SiteFrame>;
  }
  if (!catalogue) notFound();
  const [{ data: product }, { data: authData }] = await Promise.all([
    catalogue.from("products").select("*, categories(name,slug)").eq("slug", slug).eq("is_active", true).maybeSingle(),
    supabase ? supabase.auth.getUser() : Promise.resolve({ data: { user: null }, error: null }),
  ]);
  if (!product && process.env.NODE_ENV === "development") {
    const demoProduct = findDemoProduct(slug); if (!demoProduct) notFound();
    return <SiteFrame signedIn={false}><div className="demo-notice" role="note">SAMPLE ITEM · Demonstration content only; ordering becomes available after Supabase is connected.</div><ProductDetail product={demoProduct} reviews={[]} signedIn={false} /></SiteFrame>;
  }
  if (!product) notFound();
  const { data: reviews } = await catalogue.from("reviews").select("id,product_id,user_id,rating,comment,created_at").eq("product_id", product.id).order("created_at", { ascending: false });
  const googleUser = hasVerifiedGoogleIdentity(authData.user) ? authData.user : null;
  const signedIn = Boolean(googleUser);
  return <SiteFrame signedIn={signedIn}><ProductDetail product={product as unknown as Product & { categories: { name: string; slug: string } | null }} reviews={(reviews ?? []) as Review[]} signedIn={signedIn} currentUserId={googleUser?.id} /></SiteFrame>;
}

