import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { authRateLimitResponse, checkRateLimit, clearRateLimit } from "@/lib/rate-limit";
import { isCommonPassword, isSameOriginRequest, strongPasswordSchema } from "@/lib/security";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const parsed = z.object({ password: strongPasswordSchema, confirmation: z.string().max(72) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success || parsed.data.password !== parsed.data.confirmation || isCommonPassword(parsed.data.password)) return NextResponse.json({ message: "Choose a strong password and make sure both entries match." }, { status: 400 });
  const rateLimit = authRateLimitResponse(await checkRateLimit(request, "password-update", "session", 5, 900, 300), "Too many attempts. Please wait before trying again.");
  if (rateLimit) return rateLimit;
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ message: "Account service is not configured yet." }, { status: 503 });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ message: "Your reset link has expired. Request a new one." }, { status: 401 });
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return NextResponse.json({ message: "Your password could not be updated. Request a new reset link and try again." }, { status: 400 });
  await supabase.auth.signOut();
  await clearRateLimit(request, "password-update", "session");
  return NextResponse.json({ message: "Password updated." });
}
