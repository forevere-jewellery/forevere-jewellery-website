"use client";

import { useState } from "react";

type Settings = { pointsPerCurrency: number; pointSingular: string; pointPlural: string; referrerReward: number; refereeReward: number };

export function AdminLoyaltySettings({ initial }: { initial: Settings }) {
  const [settings, setSettings] = useState(initial);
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
  return <form className="admin-form" onSubmit={save}>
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
    {message && <p className="auth-message" role="status">{message}</p>}
  </form>;
}
