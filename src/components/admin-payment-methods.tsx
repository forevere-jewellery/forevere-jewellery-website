"use client";
import { useState } from "react";
import type { PaymentMethod } from "@/types/database";
export function AdminPaymentMethods({ initial }: { initial: PaymentMethod[] }) {
  const [methods, setMethods] = useState(initial); const [message, setMessage] = useState("");
  async function toggle(method: PaymentMethod) {
    const response = await fetch(`/api/admin/payments/${method.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enabled: !method.enabled }) });
    const data = await response.json(); if (!response.ok) { setMessage(data.message ?? "Setting could not be changed."); return; }
    setMethods((items) => items.map((item) => item.id === method.id ? { ...item, enabled: !method.enabled } : item));
  }
  return <><p className="admin-page-intro">Choose the payment methods customers can use at checkout.</p>{message && <p className="auth-message">{message}</p>}<div className="payment-method-admin-list">{methods.map((method) => <div className="payment-method-admin-row" key={method.id}><div><strong>{method.name}</strong><small>{method.name === "Cash on Delivery" ? "Available without an online payment provider." : "Uses the configured payment adapter."}</small></div><button className={`status-toggle ${method.enabled ? "is-on" : ""}`} onClick={() => void toggle(method)}>{method.enabled ? "Enabled" : "Disabled"}</button></div>)}</div></>;
}
