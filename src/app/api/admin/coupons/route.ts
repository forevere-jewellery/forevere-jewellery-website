import { NextResponse } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/security";
import { requireApiAdmin, writeAdminAudit } from "@/lib/supabase/require-api-admin";
const couponSchema = z.object({ code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,40}$/), kind: z.enum(["percent", "amount"]), value: z.number().finite().positive().max(10000000), minOrderValue: z.number().finite().min(0).max(100000000).default(0), maxUses: z.number().int().min(1).nullable().default(null), expiresAt: z.string().datetime().nullable().default(null), active: z.boolean().default(true) }).refine((data) => data.kind !== "percent" || data.value <= 100);
export async function GET() {
  const ctx = await requireApiAdmin(); if ("error" in ctx) return ctx.error;
  const { data, error } = await ctx.admin.from("coupons").select("*").order("created_at", { ascending: false });
  if (error) return NextResponse.json({ message: "Coupons could not be loaded." }, { status: 503 });
  return NextResponse.json({ coupons: data });
}
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const ctx = await requireApiAdmin(); if ("error" in ctx) return ctx.error;
  const parsed = couponSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Check the coupon details." }, { status: 400 });
  const v = parsed.data;
  const { data, error } = await ctx.admin.from("coupons").insert({ code: v.code, discount_percent: v.kind === "percent" ? v.value : null, discount_amount: v.kind === "amount" ? v.value : null, min_order_value: v.minOrderValue, max_uses: v.maxUses, expires_at: v.expiresAt, active: v.active }).select("id,code").single();
  if (error || !data) return NextResponse.json({ message: "Coupon could not be saved. The code may already exist." }, { status: 400 });
  try { await writeAdminAudit(ctx.admin, ctx.user.id, "create", "coupons", data.id, { code: data.code }); }
  catch { await ctx.admin.from("coupons").delete().eq("id", data.id); return NextResponse.json({ message: "Coupon was not kept because its audit record could not be saved." }, { status: 503 }); }
  return NextResponse.json({ coupon: data }, { status: 201 });
}
