"use client";

import { useState } from "react";
import Link from "next/link";
import type { Category, Product } from "@/types/database";

export function AdminProductForm({ categories, product }: { categories: Category[]; product?: Product }) {
  const [name, setName] = useState(product?.name ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [categoryId, setCategoryId] = useState(product?.category_id ?? "");
  const [price, setPrice] = useState(String(product?.price ?? ""));
  const [discount, setDiscount] = useState(String(product?.discount_percent ?? 0));
  const [stock, setStock] = useState(String(product?.stock_quantity ?? 0));
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [video, setVideo] = useState(product?.video_url ?? "");
  const [featured, setFeatured] = useState(product?.is_featured ?? false);
  const [active, setActive] = useState(product?.is_active ?? true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    const remaining = 12 - images.length;
    if (files.length > remaining) { setMessage(`You can add ${remaining} more photo${remaining === 1 ? "" : "s"} to this product (12 maximum).`); return; }
    setBusy(true); setMessage("");
    try {
      const uploaded: string[] = [];
      for (const file of Array.from(files)) {
        const form = new FormData(); form.set("file", file);
        const response = await fetch("/api/admin/media", { method: "POST", body: form });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message ?? "Upload failed.");
        uploaded.push(result.url);
      }
      setImages((current) => [...current, ...uploaded]);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Media could not be uploaded."); }
    finally { setBusy(false); }
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const payload = { name, description, categoryId: categoryId || null, price: Number(price), discountPercent: Number(discount), stockQuantity: Number(stock), images, videoUrl: video || null, isFeatured: featured, isActive: active };
    try {
      const response = await fetch(product ? `/api/admin/products/${product.id}` : "/api/admin/products", { method: product ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json();
      if (!response.ok) setMessage(result.message ?? "Product could not be saved.");
      else window.location.assign("/admin/products");
    } catch { setMessage("Product could not be saved. Please try again."); }
    finally { setBusy(false); }
  }

  return <form className="admin-form" onSubmit={save}>
    <div className="admin-form-top"><div><h1 className="admin-page-title">{product ? "Edit product" : "Add a product"}</h1><p className="admin-page-intro">Keep the details simple and lovely.</p></div><Link href="/admin/products" className="admin-back-link">Cancel</Link></div>
    <div className="admin-form-grid"><label>Product name<input required minLength={2} maxLength={160} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Golden Hour Hoops" /></label><label>Category<select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}><option value="">Choose a category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label><label>Price in ₹<input type="number" min="0" step="0.01" required value={price} onChange={(e) => setPrice(e.target.value)} /></label><label>Discount %<input type="number" min="0" max="100" step="0.01" value={discount} onChange={(e) => setDiscount(e.target.value)} /></label><label>Stock quantity<input type="number" min="0" step="1" required value={stock} onChange={(e) => setStock(e.target.value)} /></label><label>Optional video URL<input type="url" value={video} onChange={(e) => setVideo(e.target.value)} placeholder="Upload an MP4 to Supabase Storage" /></label></div>
    <label className="admin-wide-field">Description<textarea rows={5} maxLength={8000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe the piece, materials and care." /></label>
    <div className="admin-upload"><div><strong>Product photos ({images.length}/12)</strong><p>Select multiple JPG, PNG or WebP files at once. Up to 12 photos, 10 MB each.</p></div><label className="admin-upload-button">{busy ? "Uploading…" : "Add photos"}<input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => { void upload(e.target.files); e.currentTarget.value = ""; }} disabled={busy} /></label></div>
    {images.length > 0 && <div className="admin-image-list">{images.map((url, index) => <div key={url}><span className="admin-photo-thumb" style={{ backgroundImage: `url("${url}")` }} role="img" aria-label={`Product photo ${index + 1}`} /><span className="admin-photo-name">Photo {index + 1}: {new URL(url).pathname.split("/").pop()}</span><button type="button" disabled={busy} aria-label={`Remove photo ${index + 1}`} onClick={() => setImages((current) => current.filter((item) => item !== url))}>Remove</button></div>)}</div>}
    <div className="admin-checks"><label><input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} /> Featured piece</label><label><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Visible in store</label></div>
    {message && <p className="auth-message" role="status">{message}</p>}<div className="admin-form-actions"><Link href="/admin/products" className="admin-back-link">Cancel</Link><button className="button button-dark" disabled={busy}>{busy ? "Saving…" : product ? "Save changes" : "Create product"}</button></div>
  </form>;
}


