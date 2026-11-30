import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { SiteFrame } from "@/components/site-frame";
import { createClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export default async function OrderConfirmation({ params, searchParams }: { params: Promise<{ order_number: string }>; searchParams: Promise<{ payment?: string }> }) {
  const [{ order_number }, query] = await Promise.all([params, searchParams]);
  const supabase = await createClient(); if (!supabase) notFound();
  const { data: { user } } = await supabase.auth.getUser(); if (!user) redirect("/login");
  const { data: order } = await supabase.from("orders").select("id,order_number,status,subtotal,discount_amount,total,payment_method,payment_status,created_at,shipping_address_snapshot,order_items(product_name_snapshot,price_snapshot,quantity)").eq("order_number", order_number).maybeSingle();
  if (!order) notFound();
  const address = order.shipping_address_snapshot as Record<string, string>;
  const shippingAmount = Math.max(0, Number(order.total) - Number(order.subtotal) + Number(order.discount_amount));
  return <SiteFrame signedIn><main className="order-confirmation"><div className="order-confirmation-mark">✳</div><p className="eyebrow">A LITTLE MOMENT WORTH KEEPING</p><h1>Thank you for your order.</h1><p className="order-thanks">We’re getting your treasures ready with care.</p><div className="order-number-card"><span>YOUR ORDER NUMBER</span><strong>{order.order_number}</strong><small>{new Date(order.created_at).toLocaleDateString("en-IN", { dateStyle: "long" })}</small></div>{(query.payment === "pending" || order.payment_status === "pending" && order.payment_method !== "Cash on Delivery") && <p className="checkout-message">Your order is saved. Online payment is still pending; our team will help you complete it.</p>}<div className="order-confirmation-details"><section><h2>On its way to</h2><p>{address.full_name}<br />{address.line1}{address.line2 ? `, ${address.line2}` : ""}<br />{address.city}, {address.state} {address.pincode}<br />{address.phone}</p></section><section><h2>Your pieces</h2>{order.order_items.map((item, index) => <p key={index}>{item.product_name_snapshot} × {item.quantity} <span>₹{Number(item.price_snapshot * item.quantity).toLocaleString("en-IN")}</span></p>)}<p>Merchandise subtotal <span>₹{Number(order.subtotal).toLocaleString("en-IN")}</span></p>{Number(order.discount_amount) > 0 && <p>Discount <span>−₹{Number(order.discount_amount).toLocaleString("en-IN")}</span></p>}<p>Shipping <span>{shippingAmount ? `₹${shippingAmount.toLocaleString("en-IN")}` : "Free"}</span></p><p className="order-total"><strong>Total</strong><strong>₹{Number(order.total).toLocaleString("en-IN")}</strong></p></section></div><Link href="/profile/orders" className="button button-dark">View your orders <span>→</span></Link></main></SiteFrame>;
}
