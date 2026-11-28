import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteFrame } from "@/components/site-frame";
import { createClient } from "@/lib/supabase/server";

export default async function ProfileOrdersPage() {
  const supabase = await createClient();
  if (!supabase) redirect("/login?next=%2Fprofile%2Forders");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fprofile%2Forders");
  const { data: orders } = await supabase.from("orders").select("id,order_number,status,total,created_at").eq("user_id", user.id).order("created_at", { ascending: false });
  return <SiteFrame signedIn><main className="content-page profile-page"><Link className="text-link" href="/profile">← My account</Link><p className="eyebrow">YOUR FOREVERE</p><h1>Order history</h1><p className="content-intro">Have a thought to share? <Link className="text-link" href="/profile#feedback">Leave feedback →</Link></p>{!orders?.length ? <p className="content-intro">Your placed orders will appear here.</p> : <div className="content-sections">{orders.map((order) => <section className="profile-order" key={order.id}><div><h2>{order.order_number}</h2><p>{new Date(order.created_at).toLocaleDateString("en-IN", { dateStyle: "long" })} · {order.status.replaceAll("_", " ")}</p></div><strong>₹{Number(order.total).toLocaleString("en-IN")}</strong><Link className="text-link" href={`/orders/${encodeURIComponent(order.order_number)}`}>Order details →</Link></section>)}</div>}</main></SiteFrame>;
}

