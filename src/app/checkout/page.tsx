import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/checkout-form";
import { SiteFrame } from "@/components/site-frame";
import { createClient } from "@/lib/supabase/server";
import type { Address, PaymentMethod, Product } from "@/types/database";
export const dynamic = "force-dynamic";
export default async function CheckoutPage() {
  const supabase = await createClient();
  if (!supabase) return <main className="catalog-page"><h1>Checkout is getting ready.</h1><p>Connect Supabase to continue.</p></main>;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fcheckout");
  const [addressResult, cartResult, methodResult] = await Promise.all([
    supabase.from("addresses").select("*").eq("user_id", user.id).order("is_default", { ascending: false }),
    supabase.from("carts").select("id").eq("user_id", user.id).maybeSingle(),
    supabase.from("payment_methods").select("id,name,enabled,icon").eq("enabled", true).order("name"),
  ]);
  const mockPaymentsEnabled = process.env.NODE_ENV !== "production" && process.env.PAYMENT_PROVIDER === "mock";
  const paymentMethods = (methodResult.data ?? []).filter((method) => mockPaymentsEnabled || method.name === "Cash on Delivery");
  const { data: cartItems } = cartResult.data ? await supabase.from("cart_items").select("id,quantity,products(*)").eq("cart_id", cartResult.data.id) : { data: [] };
  const items = (cartItems ?? []).flatMap((item) => {
    const product = Array.isArray(item.products) ? item.products[0] : item.products;
    return product?.is_active ? [{ id: item.id, quantity: item.quantity, products: product as unknown as Product }] : [];
  });
  return <SiteFrame signedIn><CheckoutForm addresses={(addressResult.data ?? []) as Address[]} items={items} methods={paymentMethods as PaymentMethod[]} mockPaymentsEnabled={mockPaymentsEnabled} /></SiteFrame>;
}
