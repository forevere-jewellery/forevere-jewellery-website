"use client";
import { useState } from "react";
import type { OrderStatus } from "@/types/database";
type AdminOrder = { id: string; order_number: string; status: OrderStatus; subtotal: number; discount_amount: number; total: number; payment_method: string; payment_status: string; created_at: string; users: { full_name: string | null } | null; order_items: { product_name_snapshot: string; quantity: number }[] };
const statuses: OrderStatus[] = ["placed", "processing", "shipped", "out_for_delivery", "delivered", "cancelled"];
export function AdminOrdersTable({ initial }: { initial: AdminOrder[] }) {
  const [orders, setOrders] = useState(initial);
  const [message, setMessage] = useState("");
  async function update(id: string, status: OrderStatus) {
    const response = await fetch(`/api/admin/orders/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    const data = await response.json(); if (!response.ok) { setMessage(data.message ?? "Status could not be updated."); return; }
    setOrders((current) => current.map((order) => order.id === id ? { ...order, status } : order));
  }
  return <>{message && <p className="auth-message">{message}</p>}<div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead><tbody>{orders.map((order) => { const shippingAmount = Math.max(0, Number(order.total) - Number(order.subtotal) + Number(order.discount_amount)); return <tr key={order.id}><td><strong>{order.order_number}</strong><small>{new Date(order.created_at).toLocaleDateString("en-IN")}</small></td><td>{order.users?.full_name || "Customer"}</td><td>{order.order_items.map((item) => `${item.product_name_snapshot} × ${item.quantity}`).join(", ")}</td><td>₹{Number(order.total).toLocaleString("en-IN")}<small>{shippingAmount ? `Includes ₹${shippingAmount.toLocaleString("en-IN")} shipping` : "Free shipping"}</small></td><td>{order.payment_method} · {order.payment_status}</td><td><select aria-label={`Status for ${order.order_number}`} value={order.status} onChange={(e) => void update(order.id, e.target.value as OrderStatus)}>{statuses.map((status) => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}</select></td></tr>; })}</tbody></table>{!orders.length && <p className="admin-empty">No orders have arrived yet.</p>}</div></>;
}
