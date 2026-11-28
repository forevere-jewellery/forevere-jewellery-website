import { AdminDealsManager } from "@/components/admin-deals-manager";
import { createClient } from "@/lib/supabase/server";
import type { Coupon, Offer } from "@/types/database";
export default async function AdminOffersPage() {
  const supabase = await createClient();
  const [couponResult, offerResult] = supabase ? await Promise.all([
    supabase.from("coupons").select("*").order("created_at", { ascending: false }),
    supabase.from("offers").select("*").order("sort_order"),
  ]) : [{ data: [] }, { data: [] }];
  return <><p className="admin-page-intro">PROMOTIONS</p><h1 className="admin-page-title">Coupons & offers</h1><p className="admin-page-intro">Make a little room for something extra.</p><AdminDealsManager initialCoupons={(couponResult.data ?? []) as Coupon[]} initialOffers={(offerResult.data ?? []) as Offer[]} /></>;
}
