import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/security";
import { requireApiAdmin, writeAdminAudit } from "@/lib/supabase/require-api-admin";
const updateSchema = z.object({ active: z.boolean().optional(), maxUses: z.number().int().min(1).nullable().optional(), expiresAt: z.string().datetime().nullable().optional(), minOrderValue: z.number().finite().min(0).optional(), value: z.number().finite().positive().optional(), kind: z.enum(["percent", "amount"]).optional() }).refine((value) => value.kind !== "percent" || value.value === undefined || value.value <= 100);
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const ctx = await requireApiAdmin(); if ("error" in ctx) return ctx.error;
  const { id } = await params; const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!z.string().uuid().safeParse(id).success || !parsed.success) return NextResponse.json({ message: "Coupon update could not be completed." }, { status: 400 });
  const v = parsed.data; const update = { ...(v.active !== undefined ? { active: v.active } : {}), ...(v.maxUses !== undefined ? { max_uses: v.maxUses } : {}), ...(v.expiresAt !== undefined ? { expires_at: v.expiresAt } : {}), ...(v.minOrderValue !== undefined ? { min_order_value: v.minOrderValue } : {}), ...(v.value !== undefined && v.kind === "percent" ? { discount_percent: v.value, discount_amount: null } : {}), ...(v.value !== undefined && v.kind === "amount" ? { discount_amount: v.value, discount_percent: null } : {}) };
  const { error } = await ctx.admin.from("coupons").update(update).eq("id", id);
  if (error) return NextResponse.json({ message: "Coupon could not be updated." }, { status: 400 });
  try { await writeAdminAudit(ctx.admin, ctx.user.id, "update", "coupons", id, { changedFields: Object.keys(update) }); }
  catch { return NextResponse.json({ message: "Coupon changed, but its audit record could not be saved." }, { status: 503 }); }
  return NextResponse.json({ saved: true });
}
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const ctx = await requireApiAdmin(); if ("error" in ctx) return ctx.error;
  const { id } = await params; if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ message: "Coupon could not be found." }, { status: 404 });
  const { data } = await ctx.admin.from("coupons").select("code").eq("id", id).maybeSingle(); if (!data) return NextResponse.json({ message: "Coupon could not be found." }, { status: 404 });
  try { await writeAdminAudit(ctx.admin, ctx.user.id, "delete", "coupons", id, { code: data.code }); } catch { return NextResponse.json({ message: "Coupon could not be deleted because its audit record could not be saved." }, { status: 503 }); }
  const { error } = await ctx.admin.from("coupons").delete().eq("id", id); if (error) return NextResponse.json({ message: "Coupon could not be deleted." }, { status: 400 });
  return NextResponse.json({ deleted: true });
}
