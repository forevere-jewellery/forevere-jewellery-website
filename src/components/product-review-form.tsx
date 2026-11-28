"use client";

import { useState } from "react";

export function ProductReviewForm({ productId, alreadyReviewed }: { productId: string; alreadyReviewed: boolean }) {
  const [rating, setRating] = useState(5);
  const [liked, setLiked] = useState("");
  const [improve, setImprove] = useState("");
  const [recommend, setRecommend] = useState("yes");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  if (alreadyReviewed) return <p className="review-thanks">Thank you for sharing your review of this piece.</p>;
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/products/${productId}/reviews`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rating, liked, improve, recommend }) });
      const result = await response.json(); setMessage(result.message ?? "Your review could not be sent.");
      if (response.ok) window.location.reload();
    } catch { setMessage("Your review could not be sent right now."); }
    finally { setBusy(false); }
  }
  return <form className="feedback-form product-review-form" onSubmit={submit}>
    <fieldset><legend>Your rating</legend><div className="feedback-rating">{[1,2,3,4,5].map((value) => <button type="button" key={value} aria-label={`${value} out of 5`} aria-pressed={rating === value} className={value <= rating ? "selected" : ""} onClick={() => setRating(value)}>★</button>)}<span>{rating} out of 5</span></div></fieldset>
    <label>What did you like about this piece?<textarea value={liked} onChange={(event) => setLiked(event.target.value)} maxLength={1000} rows={3} placeholder="Tell other customers what stood out…" /></label>
    <label>What could be better?<textarea value={improve} onChange={(event) => setImprove(event.target.value)} maxLength={1000} rows={3} placeholder="Share a helpful suggestion…" /></label>
    <label>Would you recommend it?<select value={recommend} onChange={(event) => setRecommend(event.target.value)}><option value="yes">Yes, I would</option><option value="no">Not yet</option></select></label>
    {message && <p className="auth-message" role="status">{message}</p>}
    <button className="button button-dark" disabled={busy}>{busy ? "Sending…" : "Submit review"}</button>
  </form>;
}
