"use client";

import { useState } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { GoogleAuthButton } from "@/components/google-auth-button";

type Mode = "login" | "signup" | "admin" | "forgot" | "reset";

export function AuthForm({ initialMode, initialMessage }: { initialMode: Mode; initialMessage?: string; googleOnly?: boolean }) {
  const [termsAccepted, setTermsAccepted] = useState(false);
  const admin = initialMode === "admin";
  const heading = admin ? "Welcome back." : initialMode === "signup" ? "A little more you." : "Lovely to see you.";
  const intro = admin
    ? "Continue with the verified Google account reserved for store administration."
    : "Sign in or create your account securely with Google.";

  return <main className="auth-page">
    <Link href="/" className="auth-back">← <span>Back to the store</span></Link>
    <section className="auth-shell">
      <div className="auth-visual">
        <div className="auth-brand">forevere<span>✳</span><small>JEWELLERY</small></div>
        <div className="auth-visual-copy"><p className="eyebrow"><Sparkles size={13} /> MADE FOR YOUR MOMENTS</p><h2>Keep the things<br />that <em>feel like you.</em></h2><p>Little treasures, thoughtful details, and pieces that stay close.</p></div>
        <div className="auth-visual-mark">✳ &nbsp;EVERYDAY, ELEVATED</div>
      </div>
      <div className="auth-panel">
        <div className="auth-tabs">{admin ? <span className="admin-label">ADMIN PORTAL</span> : <span>GOOGLE ACCOUNT</span>}</div>
        <div className="auth-heading"><p className="eyebrow">{admin ? "FOREVERE · ADMIN" : "WELCOME TO FOREVERE"}</p><h1>{heading}</h1><p>{intro}</p></div>
        <div className="auth-form">
          {initialMessage && <p className="auth-message" role="status">{initialMessage}</p>}
          <label className="terms-check"><input type="checkbox" checked={termsAccepted} onChange={(event) => setTermsAccepted(event.target.checked)} /><span>I agree to the <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.</span></label>
          <GoogleAuthButton termsAccepted={termsAccepted} isAdmin={admin} />
          <p className="google-note">{admin ? "Only the verified foreverejewellery@gmail.com Google account can administer this store." : "New customers are registered automatically when they continue with Google."}</p>
        </div>
      </div>
    </section>
    <p className="auth-footnote">A little sparkle goes a long way. ✳</p>
  </main>;
}
