import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { consumeRateLimit } from "@/lib/rate-limit";
import { isSameOriginRequest, safeNextPath } from "@/lib/security";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const parsed = z.object({ next: z.string().optional() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success || !await consumeRateLimit(request, "google-auth", "provider", 10, 900, 600)) return NextResponse.json({ message: "Please wait and try again." }, { status: 429 });
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ message: "Account service is not configured yet." }, { status: 503 });
  const origin = new URL(request.url).origin;
  const next = safeNextPath(parsed.data.next ?? null, "/");
  const { data, error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}` } });
  if (error || !data.url) return NextResponse.json({ message: "Google sign in is not configured yet." }, { status: 503 });
  return NextResponse.json({ url: data.url });
}
