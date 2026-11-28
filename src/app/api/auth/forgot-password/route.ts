import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { consumeRateLimit } from "@/lib/rate-limit";
import { emailSchema, isSameOriginRequest } from "@/lib/security";

const generic = "If an account matches that address, a reset link will arrive shortly.";
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const parsed = z.object({ email: emailSchema }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: generic });
  if (!await consumeRateLimit(request, "password-reset", parsed.data.email, 4, 900, 900)) return NextResponse.json({ message: "Too many attempts. Please wait before trying again." }, { status: 429 });
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ message: "Account service is not configured yet." }, { status: 503 });
  await supabase.auth.resetPasswordForEmail(parsed.data.email, { redirectTo: `${new URL(request.url).origin}/auth/callback?next=%2Freset-password` });
  return NextResponse.json({ message: generic });
}
