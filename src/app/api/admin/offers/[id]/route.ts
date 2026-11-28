import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/security";
import { requireApiAdmin, writeAdminAudit } from "@/lib/supabase/require-api-admin";
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const ctx = await requireApiAdmin(); if ("error" in ctx) return ctx.error;
  const { id } = await params;
  const parsed = z.object({ active: z.boolean().optional(), sortOrder: z.number().int().min(0).max(10000).optional(), title: z.string().trim().min(2).max(120).optional(), description: z.string().max(1000).optional(), discountDetail: z.string().trim().min(2).max(300).optional() }).safeParse(await request.json().catch(() => null));
  if (!z.string().uuid().safeParse(id).success || !parsed.success) return NextResponse.json({ message: "Offer update could not be completed." }, { status: 400 });
  const v = parsed.data; const update = { ...(v.active !== undefined ? { active: v.active } : {}), ...(v.sortOrder !== undefined ? { sort_order: v.sortOrder } : {}), ...(v.title !== undefined ? { title: v.title } : {}), ...(v.description !== undefined ? { description: v.description } : {}), ...(v.discountDetail !== undefined ? { discount_detail: v.discountDetail } : {}) };
  const { error } = await ctx.admin.from("offers").update(update).eq("id", id);
  if (error) return NextResponse.json({ message: "Offer could not be updated." }, { status: 400 });
  try { await writeAdminAudit(ctx.admin, ctx.user.id, "update", "offers", id, { changedFields: Object.keys(update) }); } catch { return NextResponse.json({ message: "Offer changed, but its audit record could not be saved." }, { status: 503 }); }
  return NextResponse.json({ saved: true });
}
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const ctx = await requireApiAdmin(); if ("error" in ctx) return ctx.error;
  const { id } = await params; if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ message: "Offer could not be found." }, { status: 404 });
  const { data } = await ctx.admin.from("offers").select("title").eq("id", id).maybeSingle(); if (!data) return NextResponse.json({ message: "Offer could not be found." }, { status: 404 });
  try { await writeAdminAudit(ctx.admin, ctx.user.id, "delete", "offers", id, { title: data.title }); } catch { return NextResponse.json({ message: "Offer could not be deleted because its audit record could not be saved." }, { status: 503 }); }
  const { error } = await ctx.admin.from("offers").delete().eq("id", id); if (error) return NextResponse.json({ message: "Offer could not be deleted." }, { status: 400 });
  return NextResponse.json({ deleted: true });
}
