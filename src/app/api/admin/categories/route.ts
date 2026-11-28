import { NextResponse } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/security";
import { requireApiAdmin, writeAdminAudit } from "@/lib/supabase/require-api-admin";
const slugify = (value: string) => value.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 140);
const managed = (value: string | null | undefined) => { if (!value) return true; try { const base = process.env.NEXT_PUBLIC_SUPABASE_URL; return Boolean(base && new URL(value).origin === new URL(base).origin && new URL(value).pathname.includes("/storage/v1/object/public/product-media/")); } catch { return false; } };
export async function GET() {
  const ctx = await requireApiAdmin(); if ("error" in ctx) return ctx.error;
  const { data, error } = await ctx.admin.from("categories").select("*").order("sort_order");
  if (error) return NextResponse.json({ message: "Categories could not be loaded." }, { status: 503 });
  return NextResponse.json({ categories: data });
}
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const ctx = await requireApiAdmin(); if ("error" in ctx) return ctx.error;
  const parsed = z.object({ name: z.string().trim().min(2).max(80), description: z.string().max(1000).default(""), imageUrl: z.string().url().nullable().optional(), sortOrder: z.number().int().min(0).max(10000).default(0) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success || !managed(parsed.data.imageUrl)) return NextResponse.json({ message: "Check the category details and uploaded image." }, { status: 400 });
  const { data, error } = await ctx.admin.from("categories").insert({ name: parsed.data.name, slug: slugify(parsed.data.name), description: parsed.data.description, image_url: parsed.data.imageUrl ?? null, sort_order: parsed.data.sortOrder }).select("id,name,slug").single();
  if (error || !data) return NextResponse.json({ message: "Category could not be saved. Check for a duplicate name." }, { status: 400 });
  try { await writeAdminAudit(ctx.admin, ctx.user.id, "create", "categories", data.id, { name: data.name }); }
  catch { await ctx.admin.from("categories").delete().eq("id", data.id); return NextResponse.json({ message: "Category was not saved because its audit record could not be written." }, { status: 503 }); }
  return NextResponse.json({ category: data }, { status: 201 });
}
