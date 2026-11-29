"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, X } from "lucide-react";
import { useAuthCooldown } from "@/lib/use-auth-cooldown";

export function AuthPopup({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return <AuthPopupContent onClose={onClose} />;
}

function AuthPopupContent({ onClose }: { onClose: () => void }) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [terms, setTerms] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const cooldown = useAuthCooldown();
  const retrySeconds = cooldown.remainingFor(mode);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage("");
    if (mode === "signup" && (password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password))) return setMessage("Use 8+ characters with upper and lowercase letters, a number and a symbol.");
    if (mode === "signup" && password !== confirm) return setMessage("Those passwords don’t match yet.");
    if (mode === "signup" && !terms) return setMessage("Please agree to the terms and privacy policy to continue.");
    setBusy(true);
    try {
      const response = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(mode === "signup" ? { email, password, fullName: name } : { email, password }) });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.message ?? "Please try again in a moment.");
        if (response.status === 429) {
          const retryAfter = Number(result.retryAfterSeconds ?? response.headers.get("Retry-After") ?? 60);
          if (Number.isFinite(retryAfter)) cooldown.start(mode, retryAfter);
        }
      }
      else if (mode === "signup") setMessage("Check your inbox for a verification link. You can sign in once your email is confirmed.");
      else window.location.reload();
    } catch { setMessage("We couldn’t reach the account service. Please try again shortly."); }
    finally { setBusy(false); }
  }

  return <div className="auth-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="auth-popup" role="dialog" aria-modal="true" aria-labelledby="popup-title"><button className="popup-close" onClick={onClose} aria-label="Close sign in"><X size={18} /></button><div className="popup-art"><span className="auth-brand">forevere✳<small>JEWELLERY</small></span><p>Little treasures.<br /><em>Lasting stories.</em></p></div><div className="popup-form"><p className="eyebrow">WELCOME TO FOREVERE</p><div className="auth-tabs"><button className={mode === "login" ? "active" : ""} onClick={() => { setMode("login"); setPassword(""); setConfirm(""); setShowPassword(false); setShowConfirm(false); setMessage(""); }}>Sign in</button><button className={mode === "signup" ? "active" : ""} onClick={() => { setMode("signup"); setPassword(""); setConfirm(""); setShowPassword(false); setShowConfirm(false); setMessage(""); }}>Create account</button></div><h2 id="popup-title">{mode === "login" ? "Lovely to see you." : "A little more you."}</h2><form className="auth-form" autoComplete="off" onSubmit={submit}>{mode === "signup" && <label>Your name<input name="signup-name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} placeholder="How should we call you?" autoComplete="off" /></label>}<label>Email address<input type="email" name={mode === "signup" ? "signup-contact" : "signin-contact"} value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={254} placeholder="you@example.com" autoComplete="off" /></label><label>Password<div className="password-input-wrap"><input type={showPassword ? "text" : "password"} name={mode === "signup" ? "signup-passphrase" : "signin-passphrase"} value={password} onChange={(e) => setPassword(e.target.value)} required maxLength={72} placeholder="Enter your password" autoComplete="new-password" /><button type="button" className="password-visibility" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>{showPassword ? <EyeOff size={15} /> : <Eye size={15} />}</button></div></label>{mode === "signup" && <><label>Confirm password<div className="password-input-wrap"><input type={showConfirm ? "text" : "password"} name="signup-confirmation" value={confirm} onChange={(e) => setConfirm(e.target.value)} required maxLength={72} autoComplete="new-password" placeholder="Enter it once more" /><button type="button" className="password-visibility" onClick={() => setShowConfirm((value) => !value)} aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"} aria-pressed={showConfirm}>{showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}</button></div></label><label className="terms-check"><input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} /><span>I agree to the <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.</span></label></>}{mode === "login" && <Link href="/login" className="popup-forgot">Forgot password or prefer phone OTP?</Link>}{message && <p className="auth-message" role="status">{message}{retrySeconds > 0 && <> Try again in {cooldown.format(retrySeconds)}.</>}</p>}<button className="button button-dark auth-submit" disabled={busy || retrySeconds > 0}>{busy ? "Please wait…" : retrySeconds > 0 ? `Wait ${cooldown.format(retrySeconds)}` : mode === "login" ? "Sign in" : "Create my account"}</button></form><div className="auth-divider"><span>OR</span></div><p className="google-note">Google sign-in is currently unavailable. Please sign in with your email and password.</p></div></section></div>;
}
