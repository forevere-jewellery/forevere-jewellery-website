import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/security";
import { requireApiAdmin, writeAdminAudit } from "@/lib/supabase/require-api-admin";
const slugify = (value: string) => value.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 140);
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const ctx = await requireApiAdmin(); if ("error" in ctx) return ctx.error;
  const { id } = await params;
  const parsed = z.object({ name: z.string().trim().min(2).max(80).optional(), description: z.string().max(1000).optional(), imageUrl: z.string().url().nullable().optional(), sortOrder: z.number().int().min(0).max(10000).optional() }).safeParse(await request.json().catch(() => null));
  if (!z.string().uuid().safeParse(id).success || !parsed.success) return NextResponse.json({ message: "Check the category details." }, { status: 400 });
  const value = parsed.data;
  const update = { ...(value.name !== undefined ? { name: value.name, slug: slugify(value.name) } : {}), ...(value.description !== undefined ? { description: value.description } : {}), ...(value.imageUrl !== undefined ? { image_url: value.imageUrl } : {}), ...(value.sortOrder !== undefined ? { sort_order: value.sortOrder } : {}) };
  if (value.imageUrl && (!process.env.NEXT_PUBLIC_SUPABASE_URL || !value.imageUrl.startsWith(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/product-media/`))) return NextResponse.json({ message: "Choose an image uploaded to the store media library." }, { status: 400 });
  const { data, error } = await ctx.admin.from("categories").update(update).eq("id", id).select("id,name,slug").maybeSingle();
  if (error || !data) return NextResponse.json({ message: "Category could not be updated." }, { status: 400 });
  try { await writeAdminAudit(ctx.admin, ctx.user.id, "update", "categories", id, { changedFields: Object.keys(update) }); }
  catch { return NextResponse.json({ message: "Category was updated, but its audit record could not be saved." }, { status: 503 }); }
  return NextResponse.json({ category: data });
}
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const ctx = await requireApiAdmin(); if ("error" in ctx) return ctx.error;
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ message: "Category could not be found." }, { status: 404 });
  const { data } = await ctx.admin.from("categories").select("id,name").eq("id", id).maybeSingle();
  if (!data) return NextResponse.json({ message: "Category could not be found." }, { status: 404 });
  try { await writeAdminAudit(ctx.admin, ctx.user.id, "delete", "categories", id, { name: data.name }); }
  catch { return NextResponse.json({ message: "Category could not be deleted because its audit record could not be written." }, { status: 503 }); }
  const { error } = await ctx.admin.from("categories").delete().eq("id", id);
  if (error) return NextResponse.json({ message: "Category could not be deleted." }, { status: 400 });
  return NextResponse.json({ deleted: true });
}
