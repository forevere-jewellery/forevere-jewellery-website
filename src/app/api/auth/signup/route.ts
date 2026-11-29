import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { authRateLimitResponse, checkRateLimit } from "@/lib/rate-limit";
import { emailSchema, isCommonPassword, isSameOriginRequest, strongPasswordSchema } from "@/lib/security";
import { publicSiteOrigin } from "@/lib/public-site-url";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ message: "Please check your details and try again." }, { status: 400 }); }
  const parsed = z.object({ email: emailSchema, password: strongPasswordSchema, fullName: z.string().trim().min(1).max(120) }).safeParse(body);
  if (!parsed.success || isCommonPassword(parsed.data.password)) return NextResponse.json({ message: "Use a stronger password and check the details above." }, { status: 400 });
  const rateLimit = authRateLimitResponse(await checkRateLimit(request, "signup", parsed.data.email, 5, 900, 300), "Too many attempts. Please wait and try again.");
  if (rateLimit) return rateLimit;
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ message: "Account service is not configured yet." }, { status: 503 });
  const origin = publicSiteOrigin(request);
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { data: { full_name: parsed.data.fullName }, emailRedirectTo: `${origin}/auth/callback?next=%2F` },
  });
  if (error?.status === 429) return NextResponse.json({ message: "Too many attempts. Please wait and try again.", retryAfterSeconds: 60 }, { status: 429, headers: { "Retry-After": "60", "Cache-Control": "no-store" } });
  if (error?.status && error.status >= 500) return NextResponse.json({ message: "Account setup is temporarily unavailable. The store database needs its setup migration before signup can finish." }, { status: 503 });
  if (error) return NextResponse.json({ message: "If your details are eligible, a verification email is on its way. Check your inbox to continue." }, { status: 200 });
  return NextResponse.json({ message: "Check your inbox for a verification link. If an account can be created, you’ll receive an email shortly.", verificationRequired: true });
}
