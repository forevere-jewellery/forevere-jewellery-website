import { AdminOrdersTable } from "@/components/admin-orders-table";
import { createClient } from "@/lib/supabase/server";
export default async function AdminOrdersPage() {
  const supabase = await createClient();
  const { data } = supabase ? await supabase.from("orders").select("id,order_number,status,subtotal,discount_amount,total,payment_method,payment_status,created_at,users(full_name),order_items(product_name_snapshot,quantity)").order("created_at", { ascending: false }).limit(100) : { data: [] };
  return <><p className="admin-page-intro">FULFILMENT</p><h1 className="admin-page-title">Orders</h1><p className="admin-page-intro">Keep every order moving along.</p><AdminOrdersTable initial={(data ?? []) as never[]} /></>;
}
