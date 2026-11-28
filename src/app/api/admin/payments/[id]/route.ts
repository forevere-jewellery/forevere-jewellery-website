import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/security";
import { requireApiAdmin, writeAdminAudit } from "@/lib/supabase/require-api-admin";
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const ctx = await requireApiAdmin(); if ("error" in ctx) return ctx.error;
  const { id } = await params; const parsed = z.object({ enabled: z.boolean() }).safeParse(await request.json().catch(() => null));
  if (!z.string().uuid().safeParse(id).success || !parsed.success) return NextResponse.json({ message: "Payment setting could not be updated." }, { status: 400 });
  const { data, error } = await ctx.admin.from("payment_methods").update({ enabled: parsed.data.enabled }).eq("id", id).select("name,enabled").maybeSingle();
  if (error || !data) return NextResponse.json({ message: "Payment setting could not be updated." }, { status: 400 });
  try { await writeAdminAudit(ctx.admin, ctx.user.id, "update", "payment_methods", id, { name: data.name, enabled: data.enabled }); } catch { return NextResponse.json({ message: "Setting changed, but its audit record could not be saved." }, { status: 503 }); }
  return NextResponse.json({ method: data });
}
