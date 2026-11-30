import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { consumeRateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ message: "Checkout is not configured yet." }, { status: 503 });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ message: "Sign in to continue." }, { status: 401 });
  if (!await consumeRateLimit(request, "checkout-quote", user.id, 30, 60, 60)) return NextResponse.json({ message: "Please slow down and try again shortly." }, { status: 429 });
  const [{ data: cart }, { data: tiers }] = await Promise.all([
    supabase.from("carts").select("id").eq("user_id", user.id).maybeSingle(),
    supabase.from("spend_discount_tiers").select("min_spend,discount_percent").order("min_spend"),
  ]);
  const { data: items } = cart ? await supabase.from("cart_items").select("quantity,products(price,discount_percent,is_active)").eq("cart_id", cart.id) : { data: [] };
  const activeItems = (items ?? []).flatMap((item) => {
    const product = Array.isArray(item.products) ? item.products[0] : item.products;
    return product?.is_active ? [{ quantity: item.quantity, product }] : [];
  });
  const subtotal = activeItems.reduce((sum, item) => sum + Math.round(Number(item.product.price) * (1 - Number(item.product.discount_percent) / 100) * 100) / 100 * item.quantity, 0);
  const tier = (tiers ?? []).filter((candidate) => subtotal >= Number(candidate.min_spend)).at(-1);
  const spendDiscount = tier ? Math.round(subtotal * Number(tier.discount_percent)) / 100 : 0;
  const couponCode = request.nextUrl.searchParams.get("coupon")?.trim().toUpperCase() ?? "";
  let couponDiscount = 0; let couponMessage = "";
  if (couponCode) {
    try {
      const admin = createAdminClient();
      const { data: coupon } = await admin.from("coupons").select("discount_percent,discount_amount,min_order_value,max_uses,times_used,active,expires_at").eq("code", couponCode).maybeSingle();
      const available = coupon && coupon.active && (!coupon.expires_at || new Date(coupon.expires_at).getTime() > Date.now()) && (coupon.max_uses === null || coupon.times_used < coupon.max_uses) && subtotal >= Number(coupon.min_order_value);
      if (available) couponDiscount = coupon.discount_percent !== null ? Math.round((subtotal - spendDiscount) * Number(coupon.discount_percent)) / 100 : Math.min(Number(coupon.discount_amount), subtotal - spendDiscount);
      else couponMessage = "This code can’t be applied to this order.";
    } catch { couponMessage = "Coupon checking is temporarily unavailable."; }
  }
  const discount = Math.min(subtotal, spendDiscount + couponDiscount);
  const shippingAmount = subtotal < 2500 ? 100 : 0;
  return NextResponse.json({ subtotal, spendDiscount, couponDiscount, shippingAmount, total: Math.max(0, subtotal - discount) + shippingAmount, couponMessage, couponCode: couponDiscount ? couponCode : null });
}
