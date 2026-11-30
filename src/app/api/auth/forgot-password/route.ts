import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { authRateLimitResponse, checkRateLimit } from "@/lib/rate-limit";
import { emailSchema, isSameOriginRequest } from "@/lib/security";
import { publicSiteOrigin } from "@/lib/public-site-url";
import { authEmailUnavailableResponse } from "@/lib/auth-email-readiness";

const generic = "If an account matches that address, a reset link will arrive shortly.";
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const parsed = z.object({ email: emailSchema, adminRecovery: z.boolean().optional() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: generic });
  const isConfiguredAdminRecovery = parsed.data.adminRecovery === true
    && parsed.data.email === process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!isConfiguredAdminRecovery) {
    const emailUnavailable = authEmailUnavailableResponse();
    if (emailUnavailable) return emailUnavailable;
  }
  const rateLimit = authRateLimitResponse(await checkRateLimit(request, "password-reset", parsed.data.email, 4, 900, 300), "Too many attempts. Please wait before trying again.");
  if (rateLimit) return rateLimit;
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ message: "Account service is not configured yet." }, { status: 503 });
  const callback = new URL("/auth/callback", publicSiteOrigin(request));
  callback.searchParams.set("next", isConfiguredAdminRecovery ? "/reset-password?admin=1" : "/reset-password");
  await supabase.auth.resetPasswordForEmail(parsed.data.email, { redirectTo: callback.toString() });
  return NextResponse.json({ message: generic });
}
