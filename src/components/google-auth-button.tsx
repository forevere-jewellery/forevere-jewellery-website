"use client";

import Script from "next/script";
import { useCallback, useEffect, useRef, useState } from "react";

type CredentialResponse = { credential: string };
type GoogleIdApi = {
  initialize(options: { client_id: string; nonce: string; callback: (response: CredentialResponse) => void; context: "signin" | "signup" }): void;
  renderButton(parent: HTMLElement, options: { theme: "outline"; size: "large"; shape: "rectangular"; text: "continue_with"; width: number; logo_alignment: "left" }): void;
};

declare global {
  interface Window { google?: { accounts?: { id?: GoogleIdApi } } }
}

type GoogleConfig = { clientId: string; nonce: string };

export function GoogleAuthButton({
  termsAccepted,
  returnToCurrentPage = false,
  isAdmin = false,
}: {
  termsAccepted: boolean;
  returnToCurrentPage?: boolean;
  isAdmin?: boolean;
}) {
  const buttonHost = useRef<HTMLDivElement>(null);
  const initializedFor = useRef("");
  const termsAcceptedRef = useRef(termsAccepted);
  const [scriptReady, setScriptReady] = useState(false);
  const [config, setConfig] = useState<GoogleConfig | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    termsAcceptedRef.current = termsAccepted;
  }, [termsAccepted]);

  const refreshConfig = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/google/nonce", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok || typeof result.clientId !== "string" || typeof result.nonce !== "string") {
        setMessage(result.message ?? "Google sign-in is temporarily unavailable. Please try again shortly.");
        return;
      }
      setMessage("");
      setConfig({ clientId: result.clientId, nonce: result.nonce });
    } catch {
      setMessage("We couldn’t reach the account service. Please try again shortly.");
    }
  }, []);

  const handleCredential = useCallback(async (response: CredentialResponse) => {
    const acceptedTerms = termsAcceptedRef.current;
    if (!acceptedTerms) {
      setMessage("Please agree to the Terms and Privacy Policy to continue.");
      return;
    }
    setBusy(true);
    setMessage("");
    const queryNext = new URLSearchParams(window.location.search).get("next");
    const next = isAdmin
      ? "/admin"
      : returnToCurrentPage
        ? `${window.location.pathname}${window.location.search}`
        : queryNext ?? "/";
    try {
      const result = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential: response.credential, next, termsAccepted: acceptedTerms, admin: isAdmin }),
        cache: "no-store",
      });
      const data = await result.json();
      if (!result.ok || typeof data.next !== "string") {
        setMessage(data.message ?? "Google sign-in is temporarily unavailable. Please try again shortly.");
        setConfig(null);
        void refreshConfig();
        setBusy(false);
        return;
      }
      window.location.assign(data.next);
    } catch {
      setMessage("We couldn’t reach the account service. Please try again shortly.");
      setConfig(null);
      void refreshConfig();
      setBusy(false);
    }
  }, [isAdmin, refreshConfig, returnToCurrentPage]);

  useEffect(() => {
    const googleId = window.google?.accounts?.id;
    const host = buttonHost.current;
    if (!scriptReady || !config || !googleId || !host) return;
    const key = `${config.clientId}:${config.nonce}`;
    if (initializedFor.current === key) return;
    initializedFor.current = key;
    host.replaceChildren();
    googleId.initialize({ client_id: config.clientId, nonce: config.nonce, callback: (credential) => { void handleCredential(credential); }, context: isAdmin ? "signin" : "signup" });
    googleId.renderButton(host, {
      theme: "outline",
      size: "large",
      shape: "rectangular",
      text: "continue_with",
      width: Math.min(400, Math.max(220, host.clientWidth || 400)),
      logo_alignment: "left",
    });
  }, [config, handleCredential, isAdmin, scriptReady]);

  return <>
    <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" onReady={() => { setScriptReady(true); void refreshConfig(); }} />
    {message && <p className="auth-message" role="status">{message}</p>}
    <div className={`google-id-button${!termsAccepted || busy || !config ? " is-disabled" : ""}`} aria-disabled={!termsAccepted || busy || !config}>
      {!config || !scriptReady ? <span>{message ? "Google sign-in unavailable" : "Loading Google sign-in…"}</span> : <div ref={buttonHost} />}
      {(!termsAccepted || busy || !config) && <span className="google-id-button-shield" aria-hidden="true" />}
    </div>
    {busy && <p className="google-note" role="status">Checking your Google account…</p>}
  </>;
}
