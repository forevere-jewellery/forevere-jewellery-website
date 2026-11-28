"use client";
import { useState } from "react";
import type { Category } from "@/types/database";

export function AdminCategoryManager({ initial }: { initial: Category[] }) {
  const [categories, setCategories] = useState(initial);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function upload(file?: File) {
    if (!file) return;
    const form = new FormData(); form.set("file", file); setBusy(true);
    try { const response = await fetch("/api/admin/media", { method: "POST", body: form }); const data = await response.json(); if (!response.ok) throw new Error(data.message); setImageUrl(data.url); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Image could not be uploaded."); }
    finally { setBusy(false); }
  }
  async function add(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try { const response = await fetch("/api/admin/categories", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, description, imageUrl: imageUrl || null, sortOrder: categories.length + 1 }) }); const data = await response.json(); if (!response.ok) throw new Error(data.message); window.location.reload(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Category could not be saved."); }
    finally { setBusy(false); }
  }
  async function change(category: Category, update: Record<string, unknown>) {
    const response = await fetch(`/api/admin/categories/${category.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(update) });
    const data = await response.json(); if (!response.ok) { setMessage(data.message ?? "Category could not be updated."); return; }
    if (update.sortOrder !== undefined) setCategories((current) => current.map((item) => item.id === category.id ? { ...item, sort_order: Number(update.sortOrder) } : item).sort((a, b) => a.sort_order - b.sort_order));
  }
  async function remove(category: Category) {
    if (!window.confirm(`Delete “${category.name}”?`)) return;
    const response = await fetch(`/api/admin/categories/${category.id}`, { method: "DELETE" }); const data = await response.json();
    if (!response.ok) { setMessage(data.message ?? "Category could not be deleted."); return; }
    setCategories((current) => current.filter((item) => item.id !== category.id));
  }
  return <div className="category-admin-layout"><section className="admin-form"><h2 className="category-admin-heading">Your collections</h2><p className="admin-page-intro">Move collections up or down to change their storefront order.</p><div className="category-admin-list">{categories.map((category, index) => <div className="category-admin-row" key={category.id}><span className="category-order">{String(index + 1).padStart(2, "0")}</span>{category.image_url ? <img src={category.image_url} alt="" /> : <span className="category-image-placeholder">✳</span>}<strong>{category.name}</strong><div className="category-row-actions"><button disabled={index === 0} onClick={() => void change(category, { sortOrder: Math.max(0, category.sort_order - 1) })} aria-label={`Move ${category.name} up`}>↑</button><button disabled={index === categories.length - 1} onClick={() => void change(category, { sortOrder: category.sort_order + 1 })} aria-label={`Move ${category.name} down`}>↓</button><button className="delete-action" onClick={() => void remove(category)}>Delete</button></div></div>)}</div>{message && <p className="auth-message">{message}</p>}</section><form className="admin-form category-add-form" onSubmit={add}><h2 className="category-admin-heading">Add a collection</h2><label>Collection name<input required minLength={2} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Necklaces" /></label><label>Description<textarea rows={3} maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} /></label><label>Collection image <span className="field-helper">Optional · stored in Supabase Storage</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { void upload(e.target.files?.[0]); e.currentTarget.value = ""; }} disabled={busy} /></label>{imageUrl && <p className="uploaded-note">Image ready for upload ✓</p>}<button className="button button-dark" disabled={busy}>{busy ? "Saving…" : "Add collection"}</button></form></div>;
}
