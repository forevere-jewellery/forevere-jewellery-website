import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/security";
import { requireApiAdmin, writeAdminAudit } from "@/lib/supabase/require-api-admin";
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const ctx = await requireApiAdmin(); if ("error" in ctx) return ctx.error;
  const { id } = await params; if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ message: "Reward could not be found." }, { status: 404 });
  try { await writeAdminAudit(ctx.admin, ctx.user.id, "delete", "redeemable_coupons", id, {}); } catch { return NextResponse.json({ message: "Reward could not be deleted because its audit record could not be saved." }, { status: 503 }); }
  const { error } = await ctx.admin.from("redeemable_coupons").delete().eq("id", id); if (error) return NextResponse.json({ message: "Reward could not be deleted." }, { status: 400 });
  return NextResponse.json({ deleted: true });
}
