import { NextResponse } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/security";
import { requireApiAdmin, writeAdminAudit } from "@/lib/supabase/require-api-admin";
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const ctx = await requireApiAdmin(); if ("error" in ctx) return ctx.error;
  const parsed = z.object({ couponId: z.string().uuid(), pointsCost: z.number().int().min(1).max(1000000) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Check the reward details." }, { status: 400 });
  const { data, error } = await ctx.admin.from("redeemable_coupons").insert({ coupon_id: parsed.data.couponId, points_cost: parsed.data.pointsCost }).select("id").single();
  if (error || !data) return NextResponse.json({ message: "Reward could not be saved. The coupon may already be in the catalogue." }, { status: 400 });
  try { await writeAdminAudit(ctx.admin, ctx.user.id, "create", "redeemable_coupons", data.id, { pointsCost: parsed.data.pointsCost }); } catch { await ctx.admin.from("redeemable_coupons").delete().eq("id", data.id); return NextResponse.json({ message: "Reward was not kept because its audit record could not be saved." }, { status: 503 }); }
  return NextResponse.json({ saved: true }, { status: 201 });
}
