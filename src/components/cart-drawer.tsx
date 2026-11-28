"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Minus, Plus, X } from "lucide-react";
type CartProduct = { id: string; slug: string; name: string; price: number; discount_percent: number; stock_quantity: number; images: string[] };
type CartRow = { id: string; quantity: number; products: CartProduct };
const unitPrice = (item: CartRow) => Number(item.products.price) * (1 - Number(item.products.discount_percent) / 100);
export function CartDrawer({ open, onClose, onCountChange }: { open: boolean; onClose: () => void; onCountChange: (count: number) => void }) {
  const [items, setItems] = useState<CartRow[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const reload = useCallback(async () => {
    try { const response = await fetch("/api/cart"); const data = await response.json(); if (!response.ok) throw new Error(data.message); setItems(data.items ?? []); onCountChange(data.count ?? 0); setMessage(""); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Your bag could not be loaded."); }
    finally { setLoading(false); }
  }, [onCountChange]);
  useEffect(() => {
    if (!open) return;
    let active = true;
    fetch("/api/cart").then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      if (active) { setItems(data.items ?? []); onCountChange(data.count ?? 0); setMessage(""); }
    }).catch((error) => { if (active) setMessage(error instanceof Error ? error.message : "Your bag could not be loaded."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [open, onCountChange]);
  async function change(item: CartRow, quantity: number | null) {
    const response = await fetch("/api/cart", { method: quantity === null ? "DELETE" : "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(quantity === null ? { productId: item.products.id } : { productId: item.products.id, quantity }) });
    const data = await response.json(); if (!response.ok) { setMessage(data.message ?? "Your bag could not be updated."); return; }
    await reload();
  }
  const subtotal = items.reduce((sum, item) => sum + unitPrice(item) * item.quantity, 0);
  return <div className={`cart-overlay ${open ? "open" : ""}`} aria-hidden={!open} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><aside className="cart-drawer" role="dialog" aria-modal="true" aria-label="Your shopping bag"><div className="cart-drawer-head"><div><p className="eyebrow">A LITTLE SOMETHING LOVELY</p><h2>Your bag <span>({items.reduce((sum, item) => sum + item.quantity, 0)})</span></h2></div><button onClick={onClose} aria-label="Close bag"><X size={20} /></button></div>{message && <p className="auth-message">{message}</p>}{loading ? <p className="cart-empty">Opening your bag…</p> : items.length ? <div className="cart-lines">{items.map((item) => <article className="cart-line" key={item.id}><div className="cart-line-image" style={item.products.images?.[0] ? { backgroundImage: `url('${item.products.images[0]}')` } : undefined} /><div className="cart-line-details"><Link href={`/products/${item.products.slug}`} onClick={onClose}>{item.products.name}</Link><span>₹{unitPrice(item).toLocaleString("en-IN")}</span><div className="cart-quantity"><button aria-label="Remove one" onClick={() => item.quantity <= 1 ? void change(item, null) : void change(item, item.quantity - 1)}><Minus size={12} /></button><span>{item.quantity}</span><button aria-label="Add one" disabled={item.quantity >= item.products.stock_quantity} onClick={() => void change(item, item.quantity + 1)}><Plus size={12} /></button></div></div><button className="cart-remove" onClick={() => void change(item, null)}>Remove</button></article>)}</div> : <div className="cart-empty"><span>✳</span><p>Your bag is waiting for a little something lovely.</p><button className="text-link" onClick={onClose}>Keep exploring</button></div>}{items.length > 0 && <div className="cart-summary"><div><span>Subtotal</span><strong>₹{subtotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</strong></div><small>Shipping and any offers are calculated at checkout.</small><Link href="/checkout" className="button button-dark" onClick={onClose}>Continue to checkout <span>→</span></Link></div>}</aside></div>;
}
