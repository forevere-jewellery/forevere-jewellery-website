"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Address, PaymentMethod, Product } from "@/types/database";
type CheckoutItem = { id: string; quantity: number; products: Product };
type AddressDraft = { label: string; fullName: string; phone: string; line1: string; line2: string; city: string; state: string; pincode: string; isDefault: boolean };
const emptyAddress: AddressDraft = { label: "Home", fullName: "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "", isDefault: true };
export function CheckoutForm({ addresses: initialAddresses, items, methods, mockPaymentsEnabled }: { addresses: Address[]; items: CheckoutItem[]; methods: PaymentMethod[]; mockPaymentsEnabled: boolean }) {
  const [addresses, setAddresses] = useState(initialAddresses);
  const [addressId, setAddressId] = useState(initialAddresses.find((address) => address.is_default)?.id ?? initialAddresses[0]?.id ?? "");
  const [addingAddress, setAddingAddress] = useState(initialAddresses.length === 0);
  const [draft, setDraft] = useState(emptyAddress);
  const [paymentMethod, setPaymentMethod] = useState(methods[0]?.name ?? "Cash on Delivery");
  const [coupon, setCoupon] = useState("");
  const [quote, setQuote] = useState<{ subtotal: number; spendDiscount: number; couponDiscount: number; shippingAmount: number; total: number; couponMessage: string; couponCode: string | null } | null>(null);
  const idempotencyKey = useRef<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const visibleItems = useMemo(() => items.filter((item) => item.products), [items]);
  useEffect(() => { void refreshQuote(""); }, []);

  async function refreshQuote(code: string) {
    setApplyingCoupon(Boolean(code));
    try { const response = await fetch(`/api/checkout/quote${code ? `?coupon=${encodeURIComponent(code)}` : ""}`); const data = await response.json(); if (response.ok) { setQuote(data); setMessage(data.couponMessage ?? ""); } else setMessage(data.message ?? "Order totals could not be loaded."); }
    catch { setMessage("Order totals could not be loaded."); }
    finally { setApplyingCoupon(false); }
  }
  async function saveAddress() {
    setBusy(true); setMessage("");
    try { const response = await fetch("/api/addresses", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(draft) }); const data = await response.json(); if (!response.ok) throw new Error(data.message); const next = [...addresses, data.address as Address]; setAddresses(next); setAddressId(data.address.id); setAddingAddress(false); setDraft(emptyAddress); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Address could not be saved."); }
    finally { setBusy(false); }
  }
  async function placeOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!addressId) { setMessage("Choose or add a delivery address."); return; }
    setBusy(true); setMessage("");
    try {
      idempotencyKey.current ??= crypto.randomUUID();
      const response = await fetch("/api/checkout/order", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ addressId, idempotencyKey: idempotencyKey.current, couponCode: quote?.couponCode ?? null, paymentMethod }) });
      const data = await response.json();
      if (data.orderNumber) window.location.assign(`/orders/${encodeURIComponent(data.orderNumber)}${data.paymentPending ? "?payment=pending" : ""}`);
      else setMessage(data.message ?? "Your order could not be placed. Please try again.");
    } catch { setMessage("Your order could not be placed. Please try again."); }
    finally { setBusy(false); }
  }
  const money = (amount: number) => `₹${Number(amount).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

  return <main className="checkout-page"><div className="catalog-breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/">Bag</Link><span>/</span><span>Checkout</span></div><div className="checkout-heading"><p className="eyebrow">ALMOST YOURS</p><h1>Let’s make it <em>official.</em></h1><p>We’ll take good care of your little treasures.</p></div>{visibleItems.length === 0 ? <div className="catalog-empty">Your bag is empty. <Link href="/">Find a piece you love →</Link></div> : <form className="checkout-layout" onSubmit={placeOrder}><div className="checkout-main"><section className="checkout-step"><span className="step-number">01</span><div className="checkout-step-content"><h2>Where should we send it?</h2>{addresses.length > 0 && !addingAddress && <><div className="saved-addresses">{addresses.map((address) => <label className={`saved-address ${addressId === address.id ? "selected" : ""}`} key={address.id}><input type="radio" name="address" value={address.id} checked={addressId === address.id} onChange={() => setAddressId(address.id)} /><span><strong>{address.full_name} · {address.label}</strong><small>{address.line1}{address.line2 ? `, ${address.line2}` : ""}, {address.city}, {address.state} {address.pincode} · {address.phone}</small></span></label>)}</div><button type="button" className="text-link" onClick={() => setAddingAddress(true)}>Add another address <span>+</span></button></>}{addingAddress && <div className="checkout-address-fields"><div className="checkout-address-grid"><label>Full name<input required minLength={2} maxLength={120} value={draft.fullName} onChange={(e) => setDraft({ ...draft, fullName: e.target.value })} /></label><label>Phone<input required value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} placeholder="+91 98765 43210" /></label><label>Address line 1<input required value={draft.line1} onChange={(e) => setDraft({ ...draft, line1: e.target.value })} /></label><label>Address line 2 (optional)<input value={draft.line2} onChange={(e) => setDraft({ ...draft, line2: e.target.value })} /></label><label>City<input required value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} /></label><label>State<input required value={draft.state} onChange={(e) => setDraft({ ...draft, state: e.target.value })} /></label><label>PIN code<input required inputMode="numeric" pattern="[0-9]{6}" value={draft.pincode} onChange={(e) => setDraft({ ...draft, pincode: e.target.value })} /></label><label>Save as<input value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} /></label></div><button type="button" className="button button-outline" disabled={busy} onClick={() => void saveAddress()}>Save address</button></div>}</div></section>
      <section className="checkout-step"><span className="step-number">02</span><div className="checkout-step-content"><h2>A little something extra?</h2><p>Use a coupon code, if you have one.</p><div className="coupon-entry"><input aria-label="Coupon code" value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} maxLength={40} placeholder="Enter coupon code" /><button type="button" onClick={() => void refreshQuote(coupon.trim())} disabled={applyingCoupon}>{applyingCoupon ? "Checking…" : quote?.couponCode ? "Update" : "Apply"}</button></div>{message && <p className="checkout-message" role="status">{message}</p>}</div></section>
      <section className="checkout-step"><span className="step-number">03</span><div className="checkout-step-content"><h2>How would you like to pay?</h2><div className="payment-options">{methods.map((method) => <label className={`payment-choice ${paymentMethod === method.name ? "selected" : ""}`} key={method.id}><input type="radio" name="payment" value={method.name} checked={paymentMethod === method.name} onChange={() => setPaymentMethod(method.name)} /><span><strong>{method.name}</strong><small>{method.name === "Cash on Delivery" ? "Pay when your order arrives" : "Secure demo checkout"}</small></span></label>)}</div><p className="payment-demo-note">{mockPaymentsEnabled ? "Online payments are in demo mode. No card or bank details are collected." : "Online payments are not available yet."}</p></div></section></div>
      <aside className="checkout-summary"><p className="eyebrow">YOUR LITTLE TREASURES</p><h2>Order summary</h2><div className="checkout-item-list">{visibleItems.map((item) => { const unit = Number(item.products.price) * (1 - Number(item.products.discount_percent) / 100); return <div className="checkout-item" key={item.id}><div className="checkout-item-image" style={item.products.images?.[0] ? { backgroundImage: `url('${item.products.images[0]}')` } : undefined} /><div><strong>{item.products.name}</strong><small>Qty {item.quantity}</small></div><span>{money(unit * item.quantity)}</span></div>; })}</div><div className="checkout-totals"><div><span>Subtotal</span><span>{quote ? money(quote.subtotal) : "—"}</span></div>{quote?.spendDiscount ? <div><span>Spend offer</span><span>−{money(quote.spendDiscount)}</span></div> : null}{quote?.couponDiscount ? <div><span>Coupon · {quote.couponCode}</span><span>−{money(quote.couponDiscount)}</span></div> : null}<div><span>Shipping</span><span>{quote ? quote.shippingAmount ? money(quote.shippingAmount) : "Free" : "—"}</span></div><div className="checkout-grand-total"><strong>Total</strong><strong>{quote ? money(quote.total) : "—"}</strong></div></div><button className="button button-dark checkout-submit" disabled={busy || !quote || !methods.length || addingAddress}>{busy ? "Placing your order…" : "Place your order"}<span>→</span></button><p className="checkout-secure-note">✳ Your order is securely saved and confirmed by Forevere.</p></aside></form>}</main>;
}
