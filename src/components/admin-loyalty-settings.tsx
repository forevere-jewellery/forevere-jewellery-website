"use client";

import { useState } from "react";

type Settings = { pointsPerCurrency: number; pointSingular: string; pointPlural: string; referrerReward: number; refereeReward: number };
type Reward = { id: string; points_cost: number; coupons: { id: string; code: string; discount_percent: number | null; discount_amount: number | null; min_order_value: number; active: boolean } | null };

export function AdminLoyaltySettings({ initial, initialRewards }: { initial: Settings; initialRewards: Reward[] }) {
  const [settings, setSettings] = useState(initial);
  const [rewards, setRewards] = useState(initialRewards);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/loyalty", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(settings) });
      const data = await response.json(); if (!response.ok) throw new Error(data.message);
      setMessage("Loyalty settings saved.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Settings could not be saved."); }
    finally { setBusy(false); }
  }
  async function addReward(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const form = new FormData(event.currentTarget);
    const kind = String(form.get("kind"));
    try {
      const couponResponse = await fetch("/api/admin/coupons", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: String(form.get("code")), kind, value: Number(form.get("value")), minOrderValue: Number(form.get("minimum")), active: true }) });
      const couponData = await couponResponse.json(); if (!couponResponse.ok) throw new Error(couponData.message);
      const rewardResponse = await fetch("/api/admin/loyalty/redeemables", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ couponId: couponData.coupon.id, pointsCost: Number(form.get("points")) }) });
      const rewardData = await rewardResponse.json(); if (!rewardResponse.ok) { await fetch(`/api/admin/coupons/${couponData.coupon.id}`, { method: "DELETE" }); throw new Error(rewardData.message); }
      setMessage("Points reward saved and available for redemption."); window.location.reload();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Reward could not be saved."); }
    finally { setBusy(false); }
  }
  async function removeReward(reward: Reward) {
    const response = await fetch(`/api/admin/loyalty/redeemables/${reward.id}`, { method: "DELETE" });
    const data = await response.json();
    if (!response.ok) { setMessage(data.message ?? "Reward could not be removed."); return; }
    setRewards((current) => current.filter((item) => item.id !== reward.id)); setMessage("Reward removed from the points programme.");
  }
  return <div className="loyalty-admin-layout">
    <form className="admin-form" onSubmit={save}>
      <h2 className="category-admin-heading">Points programme</h2>
      <p className="admin-page-intro">Set how points are earned and the referral thank-you for a customer’s first order.</p>
      <div className="admin-form-grid">
        <label>Points per ₹1 spent<input type="number" min="0" max="100" step="0.001" value={settings.pointsPerCurrency} onChange={(e) => setSettings({ ...settings, pointsPerCurrency: Number(e.target.value) })} /></label>
        <label>Singular point name<input maxLength={30} required value={settings.pointSingular} onChange={(e) => setSettings({ ...settings, pointSingular: e.target.value })} /></label>
        <label>Plural points name<input maxLength={30} required value={settings.pointPlural} onChange={(e) => setSettings({ ...settings, pointPlural: e.target.value })} /></label>
        <label>Referrer reward<input type="number" min="0" max="1000000" step="1" value={settings.referrerReward} onChange={(e) => setSettings({ ...settings, referrerReward: Number(e.target.value) })} /></label>
        <label>New customer reward<input type="number" min="0" max="1000000" step="1" value={settings.refereeReward} onChange={(e) => setSettings({ ...settings, refereeReward: Number(e.target.value) })} /></label>
      </div>
      <button className="button button-dark" disabled={busy}>{busy ? "Saving…" : "Save loyalty settings"}</button>
    </form>
    <section className="admin-form">
      <h2 className="category-admin-heading">Redeem points for discounts</h2>
      <p className="admin-page-intro">Create a discount coupon and set how many points customers exchange for it.</p>
      <form className="admin-form-inner" onSubmit={addReward}>
        <div className="admin-form-grid">
          <label>Reward code<input name="code" required minLength={3} maxLength={40} pattern="[A-Za-z0-9_-]+" placeholder="POINTS10" /></label>
          <label>Discount type<select name="kind" defaultValue="percent"><option value="percent">Percentage</option><option value="amount">Amount in ₹</option></select></label>
          <label>Discount value<input name="value" type="number" required min="0.01" max="10000000" step="0.01" defaultValue="10" /></label>
          <label>Points to redeem<input name="points" type="number" required min="1" max="1000000" step="1" defaultValue="500" /></label>
          <label>Minimum order value (₹)<input name="minimum" type="number" min="0" max="100000000" step="1" defaultValue="0" /></label>
        </div>
        <button className="button button-dark" disabled={busy}>{busy ? "Saving…" : "Add points reward"}</button>
      </form>
      <div className="loyalty-reward-list" aria-label="Available points rewards">{rewards.map((reward) => <div className="loyalty-reward-row" key={reward.id}><div><strong>{reward.coupons?.code ?? "Discount reward"}</strong><span>{reward.points_cost.toLocaleString("en-IN")} {settings.pointPlural} · {reward.coupons?.discount_percent != null ? `${reward.coupons.discount_percent}% off` : `₹${Number(reward.coupons?.discount_amount ?? 0).toLocaleString("en-IN")} off`}</span></div><button className="delete-action" type="button" onClick={() => void removeReward(reward)}>Remove</button></div>)}{rewards.length === 0 && <p className="admin-page-intro">No point redemption rewards yet.</p>}</div>
    </section>
    {message && <p className="auth-message" role="status">{message}</p>}
  </div>;
}
