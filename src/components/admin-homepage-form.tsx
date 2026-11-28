"use client";
import { useState } from "react";
import type { HomepageContent } from "@/types/database";
export function AdminHomepageForm({ initial }: { initial: HomepageContent | null }) {
  const [image, setImage] = useState(initial?.hero_image ?? "");
  const [headline, setHeadline] = useState(initial?.hero_headline ?? "");
  const [subheadline, setSubheadline] = useState(initial?.hero_subheadline ?? "");
  const [about, setAbout] = useState(initial?.about_us_text ?? "");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function upload(file?: File) {
    if (!file) return;
    setBusy(true); const form = new FormData(); form.set("file", file);
    try { const response = await fetch("/api/admin/media", { method: "POST", body: form }); const data = await response.json(); if (!response.ok) throw new Error(data.message); setImage(data.url); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Image could not be uploaded."); }
    finally { setBusy(false); }
  }
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try { const response = await fetch("/api/admin/homepage", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ heroImage: image || null, heroHeadline: headline, heroSubheadline: subheadline, aboutUsText: about }) }); const data = await response.json(); if (!response.ok) throw new Error(data.message); setMessage("Homepage content saved."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Homepage content could not be saved."); }
    finally { setBusy(false); }
  }
  return <form className="admin-form homepage-editor" onSubmit={save}><h2 className="category-admin-heading">Storefront story</h2><p className="admin-page-intro">Edit the words customers see on your homepage.</p><label>Hero headline<input required maxLength={140} value={headline} onChange={(e) => setHeadline(e.target.value)} /></label><label>Hero subheadline<textarea rows={2} maxLength={300} value={subheadline} onChange={(e) => setSubheadline(e.target.value)} /></label><label>About Us text<textarea rows={7} maxLength={10000} value={about} onChange={(e) => setAbout(e.target.value)} /></label><div className="admin-upload"><div><strong>Hero image</strong><p>JPG, PNG or WebP, up to 10 MB · stored in Supabase Storage.</p></div><label className="admin-upload-button">{busy ? "Uploading…" : "Choose image"}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { void upload(e.target.files?.[0]); e.currentTarget.value = ""; }} /></label></div>{image && <p className="uploaded-note">Hero image connected ✓</p>}{message && <p className="auth-message" role="status">{message}</p>}<div className="admin-form-actions"><button className="button button-dark" disabled={busy}>{busy ? "Saving…" : "Save homepage"}</button></div></form>;
}
