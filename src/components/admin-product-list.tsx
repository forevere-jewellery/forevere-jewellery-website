"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Product } from "@/types/database";

type ListedProduct = Product & { categories: { name: string } | null };
const money = (value: number) => `₹${Number(value).toLocaleString("en-IN")}`;
export function AdminProductList({ products: initial }: { products: ListedProduct[] }) {
  const [products, setProducts] = useState(initial);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const visible = useMemo(() => products.filter((product) => `${product.name} ${product.categories?.name ?? ""}`.toLowerCase().includes(search.toLowerCase())), [products, search]);

  async function update(id: string, body: Record<string, unknown>) {
    const response = await fetch(`/api/admin/products/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const result = await response.json();
    if (!response.ok) { setMessage(result.message ?? "Product could not be updated."); return false; }
    setProducts((current) => current.map((product) => product.id === id ? { ...product, ...(body.isActive !== undefined ? { is_active: Boolean(body.isActive) } : {}), ...(body.stockQuantity !== undefined ? { stock_quantity: Number(body.stockQuantity) } : {}) } : product));
    return true;
  }
  async function remove(product: ListedProduct) {
    if (!window.confirm(`Delete “${product.name}”? This cannot be undone.`)) return;
    const response = await fetch(`/api/admin/products/${product.id}`, { method: "DELETE" });
    const result = await response.json();
    if (!response.ok) { setMessage(result.message ?? "Product could not be deleted."); return; }
    setProducts((current) => current.filter((item) => item.id !== product.id));
  }
  return <><div className="admin-toolbar"><input aria-label="Search products" placeholder="Search by product or category" value={search} onChange={(e) => setSearch(e.target.value)} /><Link href="/admin/products/new" className="button button-dark">Add product <span>+</span></Link></div>{message && <p className="auth-message">{message}</p>}<div className="admin-table-wrap admin-product-table"><table className="admin-table"><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Visibility</th><th></th></tr></thead><tbody>{visible.map((product) => <tr key={product.id}><td><strong>{product.name}</strong><small>{product.slug}</small></td><td>{product.categories?.name ?? "—"}</td><td>{money(product.price)}</td><td><input className="stock-input" aria-label={`Stock for ${product.name}`} type="number" min="0" value={product.stock_quantity} onChange={(e) => setProducts((current) => current.map((item) => item.id === product.id ? { ...item, stock_quantity: Number(e.target.value) } : item))} onBlur={(e) => { void update(product.id, { stockQuantity: Number(e.target.value) }); }} /></td><td><button className={`status-toggle ${product.is_active ? "is-on" : ""}`} onClick={() => void update(product.id, { isActive: !product.is_active })}>{product.is_active ? "Live" : "Hidden"}</button></td><td className="table-actions"><Link className="table-action-edit" href={`/admin/products/${product.id}`}>Edit details</Link><button className="table-action-delete" onClick={() => void remove(product)}>Delete</button></td></tr>)}</tbody></table>{visible.length === 0 && <p className="admin-empty">No products found. Add your first product to begin.</p>}</div></>;
}

