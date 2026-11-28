import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export async function consumeRateLimit(request: Request, scope: string, identity: string, limit: number, windowSeconds: number, lockSeconds: number) {
  const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.rpc("consume_rate_limit", {
      p_identity: `${scope}:${ip}:${identity.toLowerCase()}`,
      p_limit: limit,
      p_window_seconds: windowSeconds,
      p_lock_seconds: lockSeconds,
    });
    return !error && data === true;
  } catch {
    return false;
  }
}
