"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";

export function GoogleAuthButton({ termsAccepted, returnToCurrentPage = false }: { termsAccepted: boolean; returnToCurrentPage?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function continueWithGoogle() {
    setBusy(true);
    setMessage("");
    try {
      const queryNext = new URLSearchParams(window.location.search).get("next");
      const next = returnToCurrentPage
        ? `${window.location.pathname}${window.location.search}`
        : queryNext ?? "/";
      const response = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ next, termsAccepted }),
      });
      const result = await response.json();
      if (!response.ok || typeof result.url !== "string") {
        setMessage(result.message ?? "Google sign-in is temporarily unavailable. Please try again shortly.");
        setBusy(false);
        return;
      }
      window.location.assign(result.url);
    } catch {
      setMessage("We couldn’t reach the account service. Please try again shortly.");
      setBusy(false);
    }
  }

  return <>
    {message && <p className="auth-message" role="status">{message}</p>}
    <button type="button" className="button button-dark auth-submit google-auth-submit" disabled={busy || !termsAccepted} onClick={() => void continueWithGoogle()}>
      {busy ? "Opening Google…" : <><span className="google-mark" aria-hidden="true">G</span> Continue with Google <ArrowRight size={15} /></>}
    </button>
  </>;
}
