import { NextResponse } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/security";
import { requireApiAdmin, writeAdminAudit } from "@/lib/supabase/require-api-admin";
export async function PATCH(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const ctx = await requireApiAdmin(); if ("error" in ctx) return ctx.error;
  const parsed = z.object({ pointsPerCurrency: z.number().finite().min(0).max(100), pointSingular: z.string().trim().min(1).max(30), pointPlural: z.string().trim().min(1).max(30), referrerReward: z.number().int().min(0).max(1000000), refereeReward: z.number().int().min(0).max(1000000) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Check the loyalty settings." }, { status: 400 });
  const v = parsed.data;
  const [{ error: pointsError }, { error: referralError }] = await Promise.all([
    ctx.admin.from("points_settings").upsert({ id: true, points_per_currency_unit: v.pointsPerCurrency, point_name_singular: v.pointSingular, point_name_plural: v.pointPlural }, { onConflict: "id" }),
    ctx.admin.from("referral_settings").upsert({ singleton: true, referrer_reward: v.referrerReward, referee_reward: v.refereeReward }, { onConflict: "singleton" }),
  ]);
  if (pointsError || referralError) return NextResponse.json({ message: "Loyalty settings could not be saved." }, { status: 400 });
  try { await writeAdminAudit(ctx.admin, ctx.user.id, "update", "points_settings", "true", { pointsPerCurrency: v.pointsPerCurrency }); await writeAdminAudit(ctx.admin, ctx.user.id, "update", "referral_settings", "true", { referrerReward: v.referrerReward, refereeReward: v.refereeReward }); }
  catch { return NextResponse.json({ message: "Settings saved, but the audit records could not be written." }, { status: 503 }); }
  return NextResponse.json({ saved: true });
}
