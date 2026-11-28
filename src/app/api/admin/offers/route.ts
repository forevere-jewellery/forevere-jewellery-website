import { NextResponse } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/security";
import { requireApiAdmin, writeAdminAudit } from "@/lib/supabase/require-api-admin";
const managed = (value: string | null | undefined) => { if (!value) return true; try { const base = process.env.NEXT_PUBLIC_SUPABASE_URL; return Boolean(base && new URL(value).origin === new URL(base).origin && new URL(value).pathname.includes("/storage/v1/object/public/product-media/")); } catch { return false; } };
const schema = z.object({ title: z.string().trim().min(2).max(120), description: z.string().max(1000).default(""), bankOrPaymentMethod: z.string().max(100).nullable().optional(), discountDetail: z.string().trim().min(2).max(300), imageUrl: z.string().url().nullable().optional(), active: z.boolean().default(true), sortOrder: z.number().int().min(0).max(10000).default(0) });
export async function GET() {
  const ctx = await requireApiAdmin(); if ("error" in ctx) return ctx.error;
  const { data, error } = await ctx.admin.from("offers").select("*").order("sort_order");
  if (error) return NextResponse.json({ message: "Offers could not be loaded." }, { status: 503 });
  return NextResponse.json({ offers: data });
}
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const ctx = await requireApiAdmin(); if ("error" in ctx) return ctx.error;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !managed(parsed.data.imageUrl)) return NextResponse.json({ message: "Check the offer details and uploaded image." }, { status: 400 });
  const v = parsed.data;
  const { data, error } = await ctx.admin.from("offers").insert({ title: v.title, description: v.description, bank_or_payment_method: v.bankOrPaymentMethod ?? null, discount_detail: v.discountDetail, image_url: v.imageUrl ?? null, active: v.active, sort_order: v.sortOrder }).select("id,title").single();
  if (error || !data) return NextResponse.json({ message: "Offer could not be saved." }, { status: 400 });
  try { await writeAdminAudit(ctx.admin, ctx.user.id, "create", "offers", data.id, { title: data.title }); }
  catch { await ctx.admin.from("offers").delete().eq("id", data.id); return NextResponse.json({ message: "Offer was not kept because its audit record could not be saved." }, { status: 503 }); }
  return NextResponse.json({ offer: data }, { status: 201 });
}
