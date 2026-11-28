"use client";
import { useState } from "react";
type Tier = { id: string; min_spend: number; discount_percent: number };
export function AdminTiersManager({ initial }: { initial: Tier[] }) {
  const [tiers, setTiers] = useState(initial);
  const [minSpend, setMinSpend] = useState(""); const [percent, setPercent] = useState(""); const [message, setMessage] = useState(""); const [busy, setBusy] = useState(false);
  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try { const response = await fetch("/api/admin/tiers", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ minSpend: Number(minSpend), discountPercent: Number(percent) }) }); const data = await response.json(); if (!response.ok) throw new Error(data.message); setTiers((current) => [...current, data.tier].sort((a, b) => a.min_spend - b.min_spend)); setMinSpend(""); setPercent(""); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Tier could not be saved."); }
    finally { setBusy(false); }
  }
  async function remove(tier: Tier) {
    const response = await fetch(`/api/admin/tiers/${tier.id}`, { method: "DELETE" }); const data = await response.json(); if (!response.ok) { setMessage(data.message); return; } setTiers((current) => current.filter((item) => item.id !== tier.id));
  }
  return <div className="deals-layout"><form className="admin-form deals-form" onSubmit={create}><h2 className="category-admin-heading">Add a spend tier</h2><p className="admin-page-intro">Offer a percentage off when the bag reaches an amount.</p><label>Minimum spend (₹)<input required type="number" min="0" step="0.01" value={minSpend} onChange={(e) => setMinSpend(e.target.value)} /></label><label>Discount percent<input required type="number" min="0.01" max="100" step="0.01" value={percent} onChange={(e) => setPercent(e.target.value)} /></label><button className="button button-dark" disabled={busy}>{busy ? "Saving…" : "Add tier"}</button>{message && <p className="auth-message">{message}</p>}</form><section className="admin-form deals-list"><h2 className="category-admin-heading">Current spend tiers</h2>{tiers.map((tier) => <div className="deal-row" key={tier.id}><div><strong>Spend ₹{Number(tier.min_spend).toLocaleString("en-IN")}</strong><small>Get {tier.discount_percent}% off</small></div><button className="deal-delete" onClick={() => void remove(tier)}>Delete</button></div>)}{!tiers.length && <p className="admin-empty">No spend tiers yet.</p>}</section></div>;
}
