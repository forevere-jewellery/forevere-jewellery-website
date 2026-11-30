import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { authRateLimitResponse, checkRateLimit, clearRateLimit } from "@/lib/rate-limit";
import { isSameOriginRequest } from "@/lib/security";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  if (process.env.PHONE_OTP_PROVIDER !== "supabase") return NextResponse.json({ message: "Phone sign in is currently unavailable." }, { status: 503 });
  const parsed = z.object({ phone: z.string().regex(/^\+[1-9]\d{7,14}$/), token: z.string().regex(/^\d{4,10}$/) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "That code could not be verified." }, { status: 400 });
  const rateLimit = authRateLimitResponse(await checkRateLimit(request, "phone-otp-verify", parsed.data.phone, 5, 900, 300), "Too many attempts. Please request a new code later.");
  if (rateLimit) return rateLimit;
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ message: "Phone sign in is not configured yet." }, { status: 503 });
  const { data, error } = await supabase.auth.verifyOtp({ phone: parsed.data.phone, token: parsed.data.token, type: "sms" });
  if (error || !data.user) return NextResponse.json({ message: "That code could not be verified." }, { status: 400 });
  const { data: profile } = await supabase.from("users").select("role").eq("id", data.user.id).maybeSingle();
  if (profile?.role === "admin") {
    await supabase.auth.signOut();
    return NextResponse.json({ message: "Phone sign in is not available for this account." }, { status: 403 });
  }
  try {
    const admin = createAdminClient();
    const { error: profileError } = await admin.from("users").update({ phone: parsed.data.phone, phone_verified: true }).eq("id", data.user.id);
    if (profileError) throw new Error("Profile update failed.");
  } catch {
    await supabase.auth.signOut();
    return NextResponse.json({ message: "Phone sign in is temporarily unavailable. Please try again." }, { status: 503 });
  }
  await clearRateLimit(request, "phone-otp-verify", parsed.data.phone);
  return NextResponse.json({ message: "Signed in.", next: "/" });
}
