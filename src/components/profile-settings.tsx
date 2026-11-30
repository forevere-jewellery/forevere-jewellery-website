"use client";

import { useState } from "react";
import Link from "next/link";
import { SignOutButton } from "@/components/sign-out-button";

type Props = { email: string; fullName: string; phone: string; phoneVerified: boolean; points: number };

export function ProfileSettings({ email, fullName, phone, phoneVerified, points }: Props) {
  const [name, setName] = useState(fullName);
  const [phoneNumber, setPhoneNumber] = useState(phone);
  const [profileMessage, setProfileMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [rating, setRating] = useState(5);
  const [liked, setLiked] = useState("");
  const [disliked, setDisliked] = useState("");
  const [requestedStyles, setRequestedStyles] = useState("");
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [feedbackBusy, setFeedbackBusy] = useState(false);

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setProfileMessage("");
    try {
      const response = await fetch("/api/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fullName: name, phone: phoneNumber }) });
      const result = await response.json(); setProfileMessage(result.message ?? "Please try again.");
    } catch { setProfileMessage("Your profile could not be saved right now."); }
    finally { setBusy(false); }
  }

  async function submitFeedback(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setFeedbackBusy(true); setFeedbackMessage("");
    try {
      const response = await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rating, liked, disliked, requestedStyles }) });
      const result = await response.json(); setFeedbackMessage(result.message ?? "Please try again.");
      if (response.ok) { setLiked(""); setDisliked(""); setRequestedStyles(""); }
    } catch { setFeedbackMessage("Your feedback could not be sent right now."); }
    finally { setFeedbackBusy(false); }
  }

  return <div className="profile-dashboard">
    <section className="profile-card"><div className="profile-card-heading"><div><p className="eyebrow">YOUR DETAILS</p><h2>Profile information</h2></div><div className="profile-card-actions"><Link className="text-link" href="/profile/orders">Order history →</Link><SignOutButton className="button button-outline profile-logout" /></div></div>
      <form className="profile-edit-form" onSubmit={saveProfile}>
        <label>Full name<input value={name} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={120} autoComplete="name" /></label>
        <label>Email address<input value={email} readOnly aria-describedby="email-readonly-note" /><small id="email-readonly-note">Your email is managed by your Google account.</small></label>
        <label>Phone number<input value={phoneNumber} onChange={(event) => setPhoneNumber(event.target.value)} placeholder="+91…" autoComplete="tel" /><small>{phoneVerified ? "Verified number" : "For delivery contact only; phone sign-in and OTP verification are unavailable."}</small></label>
        <div className="profile-edit-actions"><button className="button button-dark" disabled={busy}>{busy ? "Saving…" : "Save profile"}</button><span>{points} loyalty points</span></div>
        {profileMessage && <p className="auth-message" role="status">{profileMessage}</p>}
      </form>
    </section>
    <section className="profile-card" id="feedback"><p className="eyebrow">A NOTE FOR US</p><h2>Share your feedback</h2><p className="feedback-intro">Your thoughts help us make the next visit and the next piece even better.</p>
      <form className="feedback-form" onSubmit={submitFeedback}>
        <fieldset><legend>How was your overall experience?</legend><div className="feedback-rating">{[1,2,3,4,5].map((value) => <button type="button" key={value} aria-label={`${value} out of 5`} aria-pressed={rating === value} className={value <= rating ? "selected" : ""} onClick={() => setRating(value)}>★</button>)}<span>{rating} out of 5</span></div></fieldset>
        <label>What did you like most?<textarea value={liked} onChange={(event) => setLiked(event.target.value)} maxLength={2000} rows={3} placeholder="Tell us what felt lovely…" /></label>
        <label>What could we improve?<textarea value={disliked} onChange={(event) => setDisliked(event.target.value)} maxLength={2000} rows={3} placeholder="Anything that could have been better…" /></label>
        <label>What styles or pieces would you like to see next?<textarea value={requestedStyles} onChange={(event) => setRequestedStyles(event.target.value)} maxLength={2000} rows={3} placeholder="Share a style, material or occasion…" /></label>
        {feedbackMessage && <p className="auth-message" role="status">{feedbackMessage}</p>}
        <button className="button button-dark" disabled={feedbackBusy}>{feedbackBusy ? "Sending…" : "Send feedback"}</button>
      </form>
    </section>
  </div>;
}
