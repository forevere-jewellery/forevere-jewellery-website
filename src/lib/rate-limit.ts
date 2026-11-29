import "server-only";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type RateLimitDecision =
  | { kind: "allowed" }
  | { kind: "limited"; retryAfterSeconds: number }
  | { kind: "unavailable" };

function getRateLimitIdentity(request: Request, scope: string, identity: string) {
  const forwardedIps = request.headers.get("x-forwarded-for")?.split(",").map((address) => address.trim()).filter(Boolean);
  const ip = request.headers.get("x-real-ip")?.trim() || forwardedIps?.at(-1) || "unknown";
  return `${scope}:${ip}:${identity.toLowerCase()}`;
}

function hashIdentity(identity: string) {
  return createHash("sha256").update(identity).digest("hex");
}

export async function checkRateLimit(request: Request, scope: string, identity: string, limit: number, windowSeconds: number, lockSeconds: number): Promise<RateLimitDecision> {
  const rateLimitIdentity = getRateLimitIdentity(request, scope, identity);
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.rpc("consume_rate_limit", {
      p_identity: rateLimitIdentity,
      p_limit: limit,
      p_window_seconds: windowSeconds,
      p_lock_seconds: lockSeconds,
    });
    if (error || typeof data !== "boolean") return { kind: "unavailable" };
    if (data) return { kind: "allowed" };

    const { data: row } = await admin.from("security_rate_limits")
      .select("locked_until")
      .eq("identity_hash", hashIdentity(rateLimitIdentity))
      .maybeSingle();
    const lockedUntil = row?.locked_until ? Date.parse(row.locked_until) : Number.NaN;
    const retryAfterSeconds = Number.isFinite(lockedUntil) && lockedUntil > Date.now()
      ? Math.ceil((lockedUntil - Date.now()) / 1000)
      : lockSeconds;
    return { kind: "limited", retryAfterSeconds: Math.max(1, retryAfterSeconds) };
  } catch {
    return { kind: "unavailable" };
  }
}

export function rateLimitResponse(decision: RateLimitDecision, message: string) {
  if (decision.kind === "allowed") return null;
  if (decision.kind === "unavailable") {
    return NextResponse.json(
      { message: "Security checks are temporarily unavailable. Please try again shortly." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    { message, retryAfterSeconds: decision.retryAfterSeconds },
    { status: 429, headers: { "Retry-After": String(decision.retryAfterSeconds), "Cache-Control": "no-store" } },
  );
}

/** Supabase Auth still enforces its own limits when this optional app-level store is unavailable. */
export function authRateLimitResponse(decision: RateLimitDecision, message: string) {
  if (decision.kind === "unavailable") return null;
  return rateLimitResponse(decision, message);
}

export async function clearRateLimit(request: Request, scope: string, identity: string) {
  try {
    const admin = createAdminClient();
    const { error } = await admin.from("security_rate_limits")
      .delete()
      .eq("identity_hash", hashIdentity(getRateLimitIdentity(request, scope, identity)));
    return !error;
  } catch {
    return false;
  }
}

/** Used by non-auth endpoints, which stay fail-closed if their rate-limit store is unavailable. */
export async function consumeRateLimit(request: Request, scope: string, identity: string, limit: number, windowSeconds: number, lockSeconds: number) {
  return (await checkRateLimit(request, scope, identity, limit, windowSeconds, lockSeconds)).kind === "allowed";
}
