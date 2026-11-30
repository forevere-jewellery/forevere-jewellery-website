"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart, X } from "lucide-react";

export type WishlistDisplayItem = {
  product_id: string;
  products: { id: string; slug: string; name: string; price: number; discount_percent: number; images: string[] | null } | null;
};

export function WishlistPage({ initialItems }: { initialItems: WishlistDisplayItem[] }) {
  const [items, setItems] = useState(initialItems);
  const [message, setMessage] = useState("");
  const [busyProduct, setBusyProduct] = useState("");

  async function remove(productId: string) {
    setBusyProduct(productId);
    setMessage("");
    try {
      const response = await fetch("/api/wishlist", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message ?? "This piece could not be removed.");
      setItems((current) => current.filter((item) => item.product_id !== productId));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "This piece could not be removed.");
    } finally {
      setBusyProduct("");
    }
  }

  return <main className="content-page wishlist-page">
    <p className="eyebrow">YOUR FOREVERE</p>
    <h1>Saved pieces</h1>
    <p className="content-intro">The little treasures you’re keeping close.</p>
    {message && <p className="auth-message" role="status">{message}</p>}
    {items.length ? <div className="wishlist-grid">{items.flatMap((item) => item.products ? [
      <article className="wishlist-card" key={item.product_id}>
        <Link href={`/products/${item.products.slug}`} className="wishlist-card-image" style={item.products.images?.[0] ? { backgroundImage: `url('${item.products.images[0]}')` } : undefined} aria-label={`View ${item.products.name}`} />
        <div className="wishlist-card-details"><div><h2><Link href={`/products/${item.products.slug}`}>{item.products.name}</Link></h2><p>₹{(Number(item.products.price) * (1 - Number(item.products.discount_percent) / 100)).toLocaleString("en-IN")}</p></div><button type="button" aria-label={`Remove ${item.products.name} from saved pieces`} onClick={() => void remove(item.product_id)} disabled={busyProduct === item.product_id}><X size={16} /></button></div>
      </article>,
    ] : [])}</div> : <section className="wishlist-empty"><Heart size={24} /><h2>No saved pieces yet.</h2><p>When something catches your eye, save it here for later.</p><Link className="button button-dark" href="/#collections">Explore the collection</Link></section>}
  </main>;
}
