"use client";
import { useState } from "react";
import type { Coupon, Offer } from "@/types/database";
type CouponDraft = { code: string; kind: "percent" | "amount"; value: string; minOrderValue: string; maxUses: string; expiresAt: string };
const emptyCoupon: CouponDraft = { code: "", kind: "percent", value: "", minOrderValue: "0", maxUses: "", expiresAt: "" };
export function AdminDealsManager({ initialCoupons, initialOffers }: { initialCoupons: Coupon[]; initialOffers: Offer[] }) {
  const [tab, setTab] = useState<"coupons" | "offers">("coupons");
  const [coupons, setCoupons] = useState(initialCoupons);
  const [offers, setOffers] = useState(initialOffers);
  const [coupon, setCoupon] = useState(emptyCoupon);
  const [offer, setOffer] = useState({ title: "", description: "", bank: "", detail: "", image: "" });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submitCoupon(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/coupons", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: coupon.code, kind: coupon.kind, value: Number(coupon.value), minOrderValue: Number(coupon.minOrderValue), maxUses: coupon.maxUses ? Number(coupon.maxUses) : null, expiresAt: coupon.expiresAt ? new Date(coupon.expiresAt).toISOString() : null, active: true }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.message); window.location.reload();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Coupon could not be saved."); }
    finally { setBusy(false); }
  }
  async function submitOffer(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try { const response = await fetch("/api/admin/offers", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: offer.title, description: offer.description, bankOrPaymentMethod: offer.bank || null, discountDetail: offer.detail, imageUrl: offer.image || null, active: true, sortOrder: offers.length }) }); const data = await response.json(); if (!response.ok) throw new Error(data.message); window.location.reload(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Offer could not be saved."); }
    finally { setBusy(false); }
  }
  async function upload(file?: File) {
    if (!file) return; const form = new FormData(); form.set("file", file); setBusy(true);
    try { const response = await fetch("/api/admin/media", { method: "POST", body: form }); const data = await response.json(); if (!response.ok) throw new Error(data.message); setOffer({ ...offer, image: data.url }); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Image could not be uploaded."); }
    finally { setBusy(false); }
  }
  async function toggleCoupon(item: Coupon) {
    const response = await fetch(`/api/admin/coupons/${item.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ active: !item.active }) }); const data = await response.json(); if (!response.ok) { setMessage(data.message); return; }
    setCoupons((current) => current.map((row) => row.id === item.id ? { ...row, active: !item.active } : row));
  }
  async function deleteCoupon(item: Coupon) {
    if (!window.confirm(`Delete coupon ${item.code}?`)) return;
    const response = await fetch(`/api/admin/coupons/${item.id}`, { method: "DELETE" }); const data = await response.json(); if (!response.ok) { setMessage(data.message); return; }
    setCoupons((current) => current.filter((row) => row.id !== item.id));
  }
  async function toggleOffer(item: Offer) {
    const response = await fetch(`/api/admin/offers/${item.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ active: !item.active }) }); const data = await response.json(); if (!response.ok) { setMessage(data.message); return; }
    setOffers((current) => current.map((row) => row.id === item.id ? { ...row, active: !item.active } : row));
  }
  async function deleteOffer(item: Offer) {
    if (!window.confirm(`Delete “${item.title}”?`)) return;
    const response = await fetch(`/api/admin/offers/${item.id}`, { method: "DELETE" }); const data = await response.json(); if (!response.ok) { setMessage(data.message); return; }
    setOffers((current) => current.filter((row) => row.id !== item.id));
  }
  return <><div className="deals-tabs"><button className={tab === "coupons" ? "active" : ""} onClick={() => setTab("coupons")}>Coupons</button><button className={tab === "offers" ? "active" : ""} onClick={() => setTab("offers")}>Offers</button></div>{message && <p className="auth-message">{message}</p>}{tab === "coupons" ? <div className="deals-layout"><form className="admin-form deals-form" onSubmit={submitCoupon}><h2 className="category-admin-heading">Create a coupon</h2><label>Coupon code<input required minLength={3} maxLength={40} value={coupon.code} onChange={(e) => setCoupon({ ...coupon, code: e.target.value.toUpperCase() })} placeholder="e.g. LITTLELOVE" /></label><label>Discount type<select value={coupon.kind} onChange={(e) => setCoupon({ ...coupon, kind: e.target.value as "percent" | "amount" })}><option value="percent">Percentage</option><option value="amount">Flat amount (₹)</option></select></label><label>Discount value<input required type="number" min="0.01" step="0.01" max={coupon.kind === "percent" ? 100 : 10000000} value={coupon.value} onChange={(e) => setCoupon({ ...coupon, value: e.target.value })} /></label><label>Minimum order value (₹)<input type="number" min="0" step="0.01" value={coupon.minOrderValue} onChange={(e) => setCoupon({ ...coupon, minOrderValue: e.target.value })} /></label><label>Usage limit (optional)<input type="number" min="1" step="1" value={coupon.maxUses} onChange={(e) => setCoupon({ ...coupon, maxUses: e.target.value })} /></label><label>Expiry (optional)<input type="datetime-local" value={coupon.expiresAt} onChange={(e) => setCoupon({ ...coupon, expiresAt: e.target.value })} /></label><button className="button button-dark" disabled={busy}>{busy ? "Saving…" : "Create coupon"}</button></form><section className="admin-form deals-list"><h2 className="category-admin-heading">Your coupons</h2>{coupons.map((item) => <div className="deal-row" key={item.id}><div><strong>{item.code}</strong><small>{item.discount_percent !== null ? `${item.discount_percent}% off` : `₹${item.discount_amount} off`} · Used {item.times_used}{item.max_uses !== null ? ` / ${item.max_uses}` : " times"}</small></div><button className={`status-toggle ${item.active ? "is-on" : ""}`} onClick={() => void toggleCoupon(item)}>{item.active ? "Live" : "Paused"}</button><button className="deal-delete" onClick={() => void deleteCoupon(item)}>Delete</button></div>)}{!coupons.length && <p className="admin-empty">No coupons yet.</p>}</section></div> : <div className="deals-layout"><form className="admin-form deals-form" onSubmit={submitOffer}><h2 className="category-admin-heading">Create an offer</h2><label>Offer title<input required minLength={2} maxLength={120} value={offer.title} onChange={(e) => setOffer({ ...offer, title: e.target.value })} /></label><label>Offer details<input required maxLength={300} value={offer.detail} onChange={(e) => setOffer({ ...offer, detail: e.target.value })} placeholder="e.g. 10% instant discount" /></label><label>Bank or payment method (optional)<input maxLength={100} value={offer.bank} onChange={(e) => setOffer({ ...offer, bank: e.target.value })} /></label><label>Description<textarea rows={3} maxLength={1000} value={offer.description} onChange={(e) => setOffer({ ...offer, description: e.target.value })} /></label><label className="admin-upload-button">{busy ? "Uploading…" : "Choose offer image"}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { void upload(e.target.files?.[0]); e.currentTarget.value = ""; }} /></label><button className="button button-dark" disabled={busy}>{busy ? "Saving…" : "Create offer"}</button></form><section className="admin-form deals-list"><h2 className="category-admin-heading">Homepage offers</h2>{offers.map((item) => <div className="deal-row" key={item.id}><div><strong>{item.title}</strong><small>{item.discount_detail}</small></div><button className={`status-toggle ${item.active ? "is-on" : ""}`} onClick={() => void toggleOffer(item)}>{item.active ? "Live" : "Paused"}</button><button className="deal-delete" onClick={() => void deleteOffer(item)}>Delete</button></div>)}{!offers.length && <p className="admin-empty">No offers yet.</p>}</section></div>}</>;
}
