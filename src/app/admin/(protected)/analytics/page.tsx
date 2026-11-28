import { createClient } from "@/lib/supabase/server";
import { AdminFinanceChart } from "@/components/admin-finance-chart";

export default async function AdminAnalyticsPage() {
  const supabase = await createClient();
  const [orders, products, customers] = supabase ? await Promise.all([
    supabase.from("orders").select("total,payment_status,status,created_at"),
    supabase.from("products").select("id", { count: "exact", head: true }).eq("is_active", true),
    supabase.from("users").select("id", { count: "exact", head: true }).eq("role", "customer"),
  ]) : [{ data: [] }, { count: 0 }, { count: 0 }];
  const rows = orders.data ?? [];
  const paidRevenue = rows.filter((order) => order.payment_status === "paid" || order.payment_status === "cod").reduce((total, order) => total + Number(order.total), 0);
  const latest = [...rows].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)).slice(0, 8);
  return <><p className="admin-page-intro">A CLEAR LOOK AT YOUR STORE</p><h1 className="admin-page-title">Analytics</h1><p className="admin-page-intro">A snapshot of orders, customers, and the catalogue.</p><div className="admin-card-grid"><article className="admin-card"><span>ORDERS</span><strong>{rows.length}</strong></article><article className="admin-card"><span>RECORDED REVENUE</span><strong>₹{paidRevenue.toLocaleString("en-IN", { maximumFractionDigits: 0 })}</strong></article><article className="admin-card"><span>ACTIVE PRODUCTS</span><strong>{products.count ?? 0}</strong></article><article className="admin-card"><span>CUSTOMERS</span><strong>{customers.count ?? 0}</strong></article></div><AdminFinanceChart orders={rows.map((order) => ({ total: Number(order.total), created_at: order.created_at, payment_status: order.payment_status, status: order.status }))} /><section className="admin-table-wrap" style={{ marginTop: 24 }}><table className="admin-table"><thead><tr><th>RECENT ORDER</th><th>DATE</th><th>STATUS</th><th>PAYMENT</th><th>TOTAL</th></tr></thead><tbody>{latest.map((order, index) => <tr key={`${order.created_at}-${index}`}><td><strong>Order</strong></td><td>{new Date(order.created_at).toLocaleDateString("en-IN")}</td><td>{order.status.replaceAll("_", " ")}</td><td>{order.payment_status}</td><td>₹{Number(order.total).toLocaleString("en-IN")}</td></tr>)}{latest.length === 0 && <tr><td colSpan={5} className="admin-empty">Your order activity will appear here.</td></tr>}</tbody></table></section></>;
}
