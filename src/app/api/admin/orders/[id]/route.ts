import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/security";
import { requireApiAdmin, writeAdminAudit } from "@/lib/supabase/require-api-admin";
const statusSchema = z.enum(["placed", "processing", "shipped", "out_for_delivery", "delivered", "cancelled"]);
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const ctx = await requireApiAdmin(); if ("error" in ctx) return ctx.error;
  const { id } = await params;
  const parsed = z.object({ status: statusSchema }).safeParse(await request.json().catch(() => null));
  if (!z.string().uuid().safeParse(id).success || !parsed.success) return NextResponse.json({ message: "Order update could not be completed." }, { status: 400 });
  const { data: before } = await ctx.admin.from("orders").select("status").eq("id", id).maybeSingle();
  if (!before) return NextResponse.json({ message: "Order could not be found." }, { status: 404 });
  const { data, error } = await ctx.admin.from("orders").update({ status: parsed.data.status }).eq("id", id).select("id,status").single();
  if (error) return NextResponse.json({ message: "Order status could not be updated." }, { status: 400 });
  try { await writeAdminAudit(ctx.admin, ctx.user.id, "update_status", "orders", id, { from: before.status, to: data.status }); }
  catch { return NextResponse.json({ message: "Order status changed, but its audit record could not be saved." }, { status: 503 }); }
  return NextResponse.json({ order: data });
}
