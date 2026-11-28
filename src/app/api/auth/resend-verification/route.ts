import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { consumeRateLimit } from "@/lib/rate-limit";
import { emailSchema, isSameOriginRequest } from "@/lib/security";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const parsed = z.object({ email: emailSchema }).safeParse(await request.json().catch(() => null));
  const generic = "If an account can be verified, a new link will arrive shortly.";
  if (!parsed.success) return NextResponse.json({ message: generic });
  if (!await consumeRateLimit(request, "resend-verification", parsed.data.email, 3, 900, 900)) return NextResponse.json({ message: "Too many attempts. Please wait before trying again." }, { status: 429 });
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ message: "Account service is not configured yet." }, { status: 503 });
  await supabase.auth.resend({ type: "signup", email: parsed.data.email, options: { emailRedirectTo: `${new URL(request.url).origin}/auth/callback?next=%2F` } });
  return NextResponse.json({ message: generic });
}
