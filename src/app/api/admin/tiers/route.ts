import { NextResponse } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/security";
import { requireApiAdmin, writeAdminAudit } from "@/lib/supabase/require-api-admin";
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const ctx = await requireApiAdmin(); if ("error" in ctx) return ctx.error;
  const parsed = z.object({ minSpend: z.number().finite().min(0).max(100000000), discountPercent: z.number().finite().min(0.01).max(100) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Check the spend tier details." }, { status: 400 });
  const { data, error } = await ctx.admin.from("spend_discount_tiers").insert({ min_spend: parsed.data.minSpend, discount_percent: parsed.data.discountPercent }).select("id,min_spend,discount_percent").single();
  if (error || !data) return NextResponse.json({ message: "Tier could not be saved. A tier may already use that amount." }, { status: 400 });
  try { await writeAdminAudit(ctx.admin, ctx.user.id, "create", "spend_discount_tiers", data.id, { minSpend: data.min_spend }); } catch { await ctx.admin.from("spend_discount_tiers").delete().eq("id", data.id); return NextResponse.json({ message: "Tier was not kept because its audit record could not be saved." }, { status: 503 }); }
  return NextResponse.json({ tier: data }, { status: 201 });
}
