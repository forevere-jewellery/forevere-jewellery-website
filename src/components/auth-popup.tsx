"use client";

import { useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { GoogleAuthButton } from "@/components/google-auth-button";

export function AuthPopup({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [termsAccepted, setTermsAccepted] = useState(false);
  if (!open) return null;
  return <div className="auth-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="auth-popup" role="dialog" aria-modal="true" aria-labelledby="popup-title">
      <button className="popup-close" onClick={onClose} aria-label="Close sign in"><X size={18} /></button>
      <div className="popup-art"><span className="auth-brand">forevere✳<small>JEWELLERY</small></span><p>Little treasures.<br /><em>Lasting stories.</em></p></div>
      <div className="popup-form">
        <p className="eyebrow">WELCOME TO FOREVERE</p>
        <h2 id="popup-title">Sign in or create an account.</h2>
        <p className="google-note">Continue securely with your Google account. New customers are registered automatically.</p>
        <label className="terms-check"><input type="checkbox" checked={termsAccepted} onChange={(event) => setTermsAccepted(event.target.checked)} /><span>I agree to the <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.</span></label>
        <GoogleAuthButton termsAccepted={termsAccepted} returnToCurrentPage />
      </div>
    </section>
  </div>;
}
