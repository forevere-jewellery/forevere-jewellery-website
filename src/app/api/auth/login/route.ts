import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { authRateLimitResponse, checkRateLimit, clearRateLimit } from "@/lib/rate-limit";
import { emailSchema, isSameOriginRequest, safeNextPath } from "@/lib/security";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const parsed = z.object({ email: emailSchema, password: z.string().min(1).max(72), next: z.string().optional() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Email or password is incorrect. If your email is not verified, check your inbox for a verification link." }, { status: 400 });
  const rateLimit = authRateLimitResponse(await checkRateLimit(request, "login", parsed.data.email, 7, 900, 300), "Too many attempts. Please wait before trying again.");
  if (rateLimit) return rateLimit;
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ message: "Account service is not configured yet." }, { status: 503 });
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error?.status === 429) return NextResponse.json({ message: "Too many attempts. Please wait before trying again.", retryAfterSeconds: 60 }, { status: 429, headers: { "Retry-After": "60", "Cache-Control": "no-store" } });
  if (error) return NextResponse.json({ message: "Email or password is incorrect. If your email is not verified, check your inbox for a verification link." }, { status: 401 });
  await clearRateLimit(request, "login", parsed.data.email);
  return NextResponse.json({ message: "Signed in.", next: safeNextPath(parsed.data.next ?? null, "/") });
}
