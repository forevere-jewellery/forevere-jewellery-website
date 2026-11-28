import { NextResponse } from "next/server";
import { z } from "zod";
import { consumeRateLimit } from "@/lib/rate-limit";
import { isSameOriginRequest } from "@/lib/security";
import { createClient } from "@/lib/supabase/server";
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const parsed = z.object({ redeemableId: z.string().uuid() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Choose a valid reward." }, { status: 400 });
  const supabase = await createClient(); if (!supabase) return NextResponse.json({ message: "Rewards are not available yet." }, { status: 503 });
  const { data: { user } } = await supabase.auth.getUser(); if (!user) return NextResponse.json({ message: "Sign in to redeem a reward." }, { status: 401 });
  if (!await consumeRateLimit(request, "points-redemption", user.id, 5, 900, 900)) return NextResponse.json({ message: "Please wait before redeeming another reward." }, { status: 429 });
  const { data, error } = await supabase.rpc("redeem_points_coupon", { p_redeemable_id: parsed.data.redeemableId });
  if (error || !data) return NextResponse.json({ message: "You may not have enough points for this reward, or it is no longer available." }, { status: 400 });
  return NextResponse.json({ code: data });
}
