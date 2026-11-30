import { SiteFrame } from "@/components/site-frame";
import { WishlistPage, type WishlistDisplayItem } from "@/components/wishlist-page";
import { requireGoogleUser } from "@/lib/supabase/require-google-user";

export const dynamic = "force-dynamic";

export default async function WishlistRoute() {
  const { supabase, user } = await requireGoogleUser("/wishlist");
  const { data } = await supabase.from("wishlist_items")
    .select("product_id,created_at,products(id,slug,name,price,discount_percent,images)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  return <SiteFrame signedIn><WishlistPage initialItems={(data ?? []) as unknown as WishlistDisplayItem[]} /></SiteFrame>;
}
