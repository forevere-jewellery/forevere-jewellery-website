"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff, Sparkles } from "lucide-react";
import { isCommonPassword } from "@/lib/password-policy";
import { useAuthCooldown } from "@/lib/use-auth-cooldown";
import { GoogleAuthButton } from "@/components/google-auth-button";

type Mode = "login" | "signup" | "admin" | "forgot" | "reset";
const rules = [
  { text: "8+ characters", test: (v: string) => v.length >= 8 },
  { text: "Uppercase & lowercase", test: (v: string) => /[a-z]/.test(v) && /[A-Z]/.test(v) },
  { text: "A number and a symbol", test: (v: string) => /[0-9]/.test(v) && /[^A-Za-z0-9]/.test(v) },
  { text: "Avoid common password phrases", test: (v: string) => !isCommonPassword(v) },
];

export function AuthForm({ initialMode, phoneEnabled = false, initialMessage, resetEmail = "", resetIsAdmin = false, googleOnly = false }: { initialMode: Mode; phoneEnabled?: boolean; initialMessage?: string; resetEmail?: string; resetIsAdmin?: boolean; googleOnly?: boolean }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState(resetEmail);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agree, setAgree] = useState(false);
  const [googleTermsAccepted, setGoogleTermsAccepted] = useState(false);
  const [adminRecovery, setAdminRecovery] = useState(initialMode === "admin" || (initialMode === "reset" && resetIsAdmin));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(initialMessage ?? "");
  const [verify, setVerify] = useState(false);
  const [phoneMode, setPhoneMode] = useState(false);
  const [phone, setPhone] = useState("");
  const [phoneCode, setPhoneCode] = useState("");
  const [phoneCodeSent, setPhoneCodeSent] = useState(false);
  const cooldown = useAuthCooldown();
  const admin = mode === "admin";
  const activeAction = phoneMode ? (phoneCodeSent ? "phone-verify" : "phone-start") : mode === "signup" ? "signup" : mode === "admin" ? "admin-login" : mode === "forgot" ? "forgot-password" : mode === "reset" ? "reset-password" : "login";
  const retrySeconds = cooldown.remainingFor(activeAction);

  function showResponseMessage(result: { message?: string; retryAfterSeconds?: number }, response: Response, action: string, fallback: string) {
    setMessage(result.message ?? fallback);
    if (response.status === 429) {
      const retryAfter = Number(result.retryAfterSeconds ?? response.headers.get("Retry-After") ?? 60);
      if (Number.isFinite(retryAfter)) cooldown.start(action, retryAfter);
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (mode === "signup" && !rules.every((rule) => rule.test(password))) return setMessage("Your password still needs to meet the highlighted rules below.");
    if (mode === "signup" && password !== confirmation) return setMessage("Those passwords don’t match yet.");
    if (mode === "signup" && !agree) return setMessage("Please agree to the terms and privacy policy to continue.");
    setBusy(true);
    try {
      const route = mode === "signup" ? "signup" : mode === "admin" ? "admin-login" : mode === "forgot" ? "forgot-password" : mode === "reset" ? "reset-password" : "login";
      const next = new URLSearchParams(window.location.search).get("next") ?? "/";
      const body = mode === "signup" ? { email, password, fullName: name } : mode === "reset" ? { password, confirmation } : mode === "forgot" ? { email, adminRecovery } : { email, password, next };
      const response = await fetch(`/api/auth/${route}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) showResponseMessage(result, response, route, "Please try again in a moment.");
      else if (mode === "signup") { setVerify(true); setMessage(result.message); }
      else if (mode === "forgot") setMessage(result.message);
      else if (mode === "reset") {
        setMode(adminRecovery ? "admin" : "login");
        setPassword("");
        setConfirmation("");
        setMessage("Your password has been updated. You can sign in now.");
      }
      else window.location.assign(result.next ?? "/");
    } catch { setMessage("We couldn’t reach the account service. Please try again shortly."); }
    finally { setBusy(false); }
  }

  async function resend() {
    setBusy(true);
    try {
      const response = await fetch("/api/auth/resend-verification", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
      const result = await response.json();
      if (!response.ok) showResponseMessage(result, response, "resend-verification", "Please try again in a moment.");
      else setMessage(result.message ?? "If an account can be verified, a new link will arrive shortly.");
    } catch { setMessage("Please try again in a moment."); }
    finally { setBusy(false); }
  }

  async function phoneSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const route = phoneCodeSent ? "verify" : "start";
      const response = await fetch(`/api/auth/phone/${route}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(phoneCodeSent ? { phone, token: phoneCode } : { phone }) });
      const result = await response.json();
      if (!response.ok) showResponseMessage(result, response, `phone-${route}`, "Phone sign in is temporarily unavailable.");
      else if (phoneCodeSent) window.location.assign(result.next ?? "/");
      else { setPhoneCodeSent(true); setMessage(result.message); }
    } catch { setMessage("Phone sign in is temporarily unavailable."); }
    finally { setBusy(false); }
  }

  const heading = googleOnly ? "A little more you." : mode === "signup" ? "A little more you." : admin ? "Welcome back." : mode === "forgot" ? "Let’s get you back." : mode === "reset" ? "A fresh start." : "Lovely to see you.";
  const intro = googleOnly ? "Sign in or create your account securely with Google." : mode === "signup" ? "Create an account for your forever favourites." : admin ? "Sign in to your store workspace." : mode === "forgot" ? "We’ll send a secure link to reset your password." : mode === "reset" ? "Choose a new password for your account." : "Sign in and pick up where you left off.";

  return <main className="auth-page">
    <Link href="/" className="auth-back">← <span>Back to the store</span></Link>
    <section className="auth-shell">
      <div className="auth-visual"><div className="auth-brand">forevere<span>✳</span><small>JEWELLERY</small></div><div className="auth-visual-copy"><p className="eyebrow"><Sparkles size={13} /> MADE FOR YOUR MOMENTS</p><h2>Keep the things<br />that <em>feel like you.</em></h2><p>Little treasures, thoughtful details, and pieces that stay close.</p></div><div className="auth-visual-mark">✳ &nbsp;EVERYDAY, ELEVATED</div></div>
      <div className="auth-panel">
        <div className="auth-tabs">{!googleOnly && !admin && mode !== "forgot" && mode !== "reset" && <><button className={mode === "login" ? "active" : ""} onClick={() => { setMode("login"); setMessage(""); }}>Sign in</button><button className={mode === "signup" ? "active" : ""} onClick={() => { setMode("signup"); setMessage(""); }}>Create account</button></>}{admin && <span className="admin-label">ADMIN PORTAL</span>}</div>
        <div className="auth-heading"><p className="eyebrow">{admin ? "FOREVERE · ADMIN" : "WELCOME TO FOREVERE"}</p><h1>{phoneMode ? "A code for you." : heading}</h1><p>{phoneMode ? "We’ll text a one-time code to your phone." : intro}</p></div>
        {googleOnly ? <div className="auth-form"><label className="terms-check"><input type="checkbox" checked={googleTermsAccepted} onChange={(event) => setGoogleTermsAccepted(event.target.checked)} /><span>I agree to the <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.</span></label><GoogleAuthButton termsAccepted={googleTermsAccepted} /><p className="google-note">New customers are registered automatically when they continue with Google.</p></div> : verify ? <div className="verification-box"><div className="verification-icon">✉</div><h2>One last little step.</h2><p>Check your inbox for a verification link. You’ll be able to sign in once your email is confirmed.</p>{message && <p className="auth-message" role="status">{message}{cooldown.remainingFor("resend-verification") > 0 && <> Try again in {cooldown.format(cooldown.remainingFor("resend-verification"))}.</>}</p>}<button className="button button-outline" onClick={resend} disabled={busy || cooldown.remainingFor("resend-verification") > 0}>{busy ? "Sending…" : cooldown.remainingFor("resend-verification") > 0 ? `Wait ${cooldown.format(cooldown.remainingFor("resend-verification"))}` : "Resend verification email"}</button><button className="text-link auth-small-link" onClick={() => { setVerify(false); setMode("login"); }}>Back to sign in</button></div> : phoneMode ? <form className="auth-form" onSubmit={phoneSubmit}>
          <label>Phone number<input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" required pattern="\+[1-9][0-9]{7,14}" placeholder="+91 98765 43210" disabled={phoneCodeSent} /></label>
          {phoneCodeSent && <label>One-time code<input inputMode="numeric" autoComplete="one-time-code" value={phoneCode} onChange={(e) => setPhoneCode(e.target.value)} required pattern="[0-9]{4,10}" placeholder="Enter the code we sent" /></label>}
          {message && <p className="auth-message" role="status">{message}{retrySeconds > 0 && <> Try again in {cooldown.format(retrySeconds)}.</>}</p>}
          <button className="button button-dark auth-submit" disabled={busy || retrySeconds > 0}>{busy ? "Please wait…" : retrySeconds > 0 ? `Wait ${cooldown.format(retrySeconds)}` : phoneCodeSent ? "Verify and continue" : "Send one-time code"}<ArrowRight size={15} /></button>
          {phoneCodeSent && <button type="button" className="auth-inline" onClick={() => { setPhoneCodeSent(false); setPhoneCode(""); setMessage("Enter your number to request another code."); }} disabled={busy}>Send a new code</button>}
          <button type="button" className="text-link auth-small-link" onClick={() => { setPhoneMode(false); setPhoneCodeSent(false); setMessage(""); }}>Back to email sign in</button>
        </form> : <form className="auth-form" onSubmit={submit} autoComplete={admin ? "off" : undefined}>
          {mode === "signup" && <label>Your name<input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required maxLength={120} placeholder="How should we call you?" /></label>}
          {mode === "reset" ? <p className="auth-account-note">Resetting the password for <strong>{resetEmail}</strong>. This identity comes from your verified reset link.</p> : <label>Email address<input type="email" name={admin ? "admin-identifier" : "email"} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete={admin ? "off" : "email"} autoCapitalize="none" spellCheck={false} required maxLength={254} placeholder="you@example.com" /></label>}
          {mode !== "forgot" && <label>{mode === "reset" ? "New password" : "Password"}<span className="password-wrap"><input type={showPassword ? "text" : "password"} name={admin ? "admin-secret" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={admin ? "new-password" : mode === "login" ? "current-password" : "new-password"} required maxLength={72} placeholder="Enter your password" /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>}
          {mode === "signup" && <><div className="password-rules">{rules.map((rule) => <span className={rule.test(password) ? "met" : ""} key={rule.text}><i />{rule.text}</span>)}</div><label className="terms-check"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /><span>I agree to the <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.</span></label><label>Confirm password<input type={showPassword ? "text" : "password"} value={confirmation} onChange={(e) => setConfirmation(e.target.value)} autoComplete="new-password" required maxLength={72} placeholder="Enter it once more" /></label></>}
          {mode === "reset" && <><div className="password-rules">{rules.map((rule) => <span className={rule.test(password) ? "met" : ""} key={rule.text}><i />{rule.text}</span>)}</div><label>Confirm new password<input type={showPassword ? "text" : "password"} value={confirmation} onChange={(e) => setConfirmation(e.target.value)} autoComplete="new-password" required maxLength={72} placeholder="Enter it once more" /></label></>}
          {!googleOnly && (mode === "login" || admin) && <div className="auth-options"><button type="button" className="auth-inline" onClick={() => { setAdminRecovery(admin); setMode("forgot"); setMessage(""); }}>Forgot password?</button></div>}
          {message && <p className="auth-message" role="status">{message}{retrySeconds > 0 && <> Try again in {cooldown.format(retrySeconds)}.</>}</p>}
          <button className="button button-dark auth-submit" disabled={busy || retrySeconds > 0}>{busy ? <><span className="spinner" /> Please wait</> : retrySeconds > 0 ? <>Wait {cooldown.format(retrySeconds)}</> : <>{mode === "signup" ? "Create my account" : mode === "forgot" ? "Send reset link" : mode === "reset" ? "Update password" : admin ? "Sign in to admin" : "Sign in"}<ArrowRight size={15} /></>}</button>
        </form>}
        {!googleOnly && !admin && !phoneMode && (mode === "login" || mode === "signup") && <>{!googleOnly && <div className="auth-divider"><span>OR</span></div>}<p className="google-note">Google sign-in isn’t currently available. Please sign in with your email and password.</p>{phoneEnabled && <p className="phone-note">Prefer your phone? <button type="button" onClick={() => setPhoneMode(true)}>Continue with OTP</button></p>}</>}
        {admin && <p className="admin-note">Store access is limited to authorized admin accounts. Customer and Google sign in are not enabled here.</p>}
        {!admin && mode === "forgot" && <button className="text-link auth-small-link" onClick={() => { setMode("login"); setMessage(""); }}>Back to sign in</button>}
      </div>
    </section><p className="auth-footnote">A little sparkle goes a long way. ✳</p>
  </main>;
}
