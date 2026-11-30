import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { authRateLimitResponse, checkRateLimit } from "@/lib/rate-limit";
import { isSameOriginRequest, safeNextPath } from "@/lib/security";
import { publicSiteOrigin } from "@/lib/public-site-url";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const parsed = z.object({ next: z.string().optional(), termsAccepted: z.literal(true) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Please accept the Terms and Privacy Policy to continue." }, { status: 400 });
  const rateLimit = authRateLimitResponse(await checkRateLimit(request, "google-oauth", "start", 10, 900, 120), "Too many attempts. Please wait before trying again.");
  if (rateLimit) return rateLimit;
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ message: "Account service is not configured yet." }, { status: 503 });

  const callback = new URL("/auth/callback", publicSiteOrigin(request));
  callback.searchParams.set("next", safeNextPath(parsed.data.next ?? null, "/"));
  const { data, error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback.toString() } });
  if (error || !data.url) return NextResponse.json({ message: "Google sign-in is temporarily unavailable. Please try again shortly." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  return NextResponse.json({ url: data.url }, { headers: { "Cache-Control": "no-store" } });
}
