"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function SignOutButton({ className = "account-link" }: { className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function signOut() {
    setBusy(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      if (response.ok) { router.replace("/"); router.refresh(); }
    } finally { setBusy(false); }
  }
  return <button className={className} type="button" onClick={() => void signOut()} disabled={busy}>{busy ? "Signing out…" : "Log out"}</button>;
}
