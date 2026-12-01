import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSameOriginRequest, safeNextPath } from "@/lib/security";
import { authRateLimitResponse, checkRateLimit } from "@/lib/rate-limit";
import { hasVerifiedGoogleIdentity, isStoreAdmin } from "@/lib/supabase/require-google-user";

const schema = z.object({
  credential: z.string().min(100).max(10_000),
  next: z.string().optional(),
  termsAccepted: z.literal(true),
  admin: z.boolean().optional().default(false),
});

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Google sign-in could not be completed." }, { status: 400 });
  const nonce = request.cookies.get("fj_google_nonce")?.value;
  if (!nonce) return NextResponse.json({ message: "This sign-in attempt expired. Please try again." }, { status: 401 });

  const rateLimit = authRateLimitResponse(await checkRateLimit(request, "google-id-token", "sign-in", 10, 900, 120), "Too many attempts. Please wait before trying again.");
  if (rateLimit) return rateLimit;
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ message: "Account service is not configured yet." }, { status: 503 });

  const { data, error } = await supabase.auth.signInWithIdToken({ provider: "google", token: parsed.data.credential, nonce });
  if (error || !hasVerifiedGoogleIdentity(data.user)) {
    await supabase.auth.signOut();
    const response = NextResponse.json({ message: "Google could not verify this account. Please try again." }, { status: 401, headers: { "Cache-Control": "no-store" } });
    response.cookies.set("fj_google_nonce", "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/api/auth/google", maxAge: 0 });
    return response;
  }
  const isAdminUser = isStoreAdmin(data.user);
  if (parsed.data.admin && !isAdminUser) {
    await supabase.auth.signOut();
    const response = NextResponse.json({ message: "This Google account is not authorized for store administration." }, { status: 403, headers: { "Cache-Control": "no-store" } });
    response.cookies.set("fj_google_nonce", "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/api/auth/google", maxAge: 0 });
    return response;
  }

  const fallback = parsed.data.admin || isAdminUser ? "/admin" : "/";
  const requestedNext = safeNextPath(parsed.data.next ?? null, fallback);
  const next = isAdminUser
    ? "/admin"
    : requestedNext === "/admin" || requestedNext.startsWith("/admin/")
      ? "/"
      : requestedNext;
  const response = NextResponse.json({ next }, { headers: { "Cache-Control": "no-store" } });
  response.cookies.set("fj_google_nonce", "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/api/auth/google", maxAge: 0 });
  return response;
}
