import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/security";
import { requireApiAdmin, writeAdminAudit } from "@/lib/supabase/require-api-admin";
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const ctx = await requireApiAdmin(); if ("error" in ctx) return ctx.error;
  const { id } = await params; const parsed = z.object({ minSpend: z.number().finite().min(0).max(100000000).optional(), discountPercent: z.number().finite().min(0.01).max(100).optional() }).safeParse(await request.json().catch(() => null));
  if (!z.string().uuid().safeParse(id).success || !parsed.success) return NextResponse.json({ message: "Tier update could not be completed." }, { status: 400 });
  const update = { ...(parsed.data.minSpend !== undefined ? { min_spend: parsed.data.minSpend } : {}), ...(parsed.data.discountPercent !== undefined ? { discount_percent: parsed.data.discountPercent } : {}) };
  const { error } = await ctx.admin.from("spend_discount_tiers").update(update).eq("id", id);
  if (error) return NextResponse.json({ message: "Tier could not be updated." }, { status: 400 });
  try { await writeAdminAudit(ctx.admin, ctx.user.id, "update", "spend_discount_tiers", id, { changedFields: Object.keys(update) }); } catch { return NextResponse.json({ message: "Tier changed, but its audit record could not be saved." }, { status: 503 }); }
  return NextResponse.json({ saved: true });
}
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const ctx = await requireApiAdmin(); if ("error" in ctx) return ctx.error;
  const { id } = await params; if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ message: "Tier could not be found." }, { status: 404 });
  try { await writeAdminAudit(ctx.admin, ctx.user.id, "delete", "spend_discount_tiers", id, {}); } catch { return NextResponse.json({ message: "Tier could not be deleted because its audit record could not be saved." }, { status: 503 }); }
  const { error } = await ctx.admin.from("spend_discount_tiers").delete().eq("id", id); if (error) return NextResponse.json({ message: "Tier could not be deleted." }, { status: 400 });
  return NextResponse.json({ deleted: true });
}
