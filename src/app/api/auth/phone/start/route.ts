import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { authRateLimitResponse, checkRateLimit } from "@/lib/rate-limit";
import { isSameOriginRequest } from "@/lib/security";

const phoneSchema = z.string().regex(/^\+[1-9]\d{7,14}$/);
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  if (process.env.PHONE_OTP_PROVIDER !== "supabase") return NextResponse.json({ message: "Phone sign in is currently unavailable." }, { status: 503 });
  const parsed = z.object({ phone: phoneSchema }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Enter a phone number in international format, including + and country code." }, { status: 400 });
  const rateLimit = authRateLimitResponse(await checkRateLimit(request, "phone-otp-send", parsed.data.phone, 4, 900, 300), "Too many requests. Please wait before trying again.");
  if (rateLimit) return rateLimit;
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ message: "Phone sign in is not configured yet." }, { status: 503 });
  const { error } = await supabase.auth.signInWithOtp({ phone: parsed.data.phone, options: { shouldCreateUser: true } });
  if (error) return NextResponse.json({ message: "Phone verification is temporarily unavailable. Please try again shortly." }, { status: 503 });
  return NextResponse.json({ message: "If the number can receive a code, it will arrive shortly." });
}
