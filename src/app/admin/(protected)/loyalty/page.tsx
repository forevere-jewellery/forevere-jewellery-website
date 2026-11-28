import { AdminLoyaltySettings } from "@/components/admin-loyalty-settings";
import { createClient } from "@/lib/supabase/server";

export default async function AdminLoyaltyPage() {
  const supabase = await createClient();
  const [points, referrals, rewards] = supabase ? await Promise.all([
    supabase.from("points_settings").select("points_per_currency_unit,point_name_singular,point_name_plural").eq("id", true).maybeSingle(),
    supabase.from("referral_settings").select("referrer_reward,referee_reward").eq("singleton", true).maybeSingle(),
    supabase.from("redeemable_coupons").select("id,points_cost,coupons(id,code,discount_percent,discount_amount,min_order_value,active)").order("points_cost"),
  ]) : [{ data: null }, { data: null }, { data: [] }];
  const p = points.data; const r = referrals.data;
  return <><p className="admin-page-intro">CUSTOMER CARE</p><h1 className="admin-page-title">Loyalty points</h1><p className="admin-page-intro">Give every little thank-you a thoughtful value.</p><AdminLoyaltySettings initial={{ pointsPerCurrency: Number(p?.points_per_currency_unit ?? 1), pointSingular: p?.point_name_singular ?? "Point", pointPlural: p?.point_name_plural ?? "Points", referrerReward: Number(r?.referrer_reward ?? 0), refereeReward: Number(r?.referee_reward ?? 0) }} initialRewards={(rewards.data ?? []) as never[]} /></>;
}
