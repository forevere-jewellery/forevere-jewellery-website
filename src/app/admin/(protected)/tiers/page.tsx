import { AdminTiersManager } from "@/components/admin-tiers-manager";
import { createClient } from "@/lib/supabase/server";
export default async function AdminTiersPage() {
  const supabase = await createClient(); const { data } = supabase ? await supabase.from("spend_discount_tiers").select("*").order("min_spend") : { data: [] };
  return <><p className="admin-page-intro">PROMOTIONS</p><h1 className="admin-page-title">Spend discounts</h1><p className="admin-page-intro">Reward a little extra love at checkout.</p><AdminTiersManager initial={(data ?? []) as { id: string; min_spend: number; discount_percent: number }[]} /></>;
}
