"use client";

import { useEffect, useState } from "react";

export function useAuthCooldown() {
  const [cooldown, setCooldown] = useState<{ action: string; until: number } | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (!cooldown) return;
    const deadline = cooldown.until;
    const timer = window.setInterval(() => {
      const currentTime = Date.now();
      setNow(currentTime);
      if (currentTime >= deadline) setCooldown((active) => active?.until === deadline ? null : active);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  function start(action: string, seconds: number) {
    const safeSeconds = Math.min(3600, Math.max(0, Math.ceil(seconds)));
    if (safeSeconds === 0) return;
    const currentTime = Date.now();
    setNow(currentTime);
    setCooldown({ action, until: currentTime + safeSeconds * 1000 });
  }

  function remainingFor(action: string) {
    return cooldown?.action === action ? Math.max(0, Math.ceil((cooldown.until - now) / 1000)) : 0;
  }

  function format(seconds: number) {
    const minutes = Math.floor(seconds / 60);
    const remainder = String(seconds % 60).padStart(2, "0");
    return minutes ? `${minutes}:${remainder}` : `0:${remainder}`;
  }

  return { start, remainingFor, format };
}
