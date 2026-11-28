import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/security";
import { requireApiAdmin, writeAdminAudit } from "@/lib/supabase/require-api-admin";

const updateSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(), description: z.string().trim().max(8000).optional(),
  categoryId: z.string().uuid().nullable().optional(), price: z.number().finite().min(0).max(100000000).optional(),
  discountPercent: z.number().finite().min(0).max(100).optional(), stockQuantity: z.number().int().min(0).max(1000000).optional(),
  images: z.array(z.string().url()).max(12).optional(), videoUrl: z.string().url().nullable().optional(),
  isFeatured: z.boolean().optional(), isActive: z.boolean().optional(),
});
const slugify = (value: string) => value.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 150);
function managed(value: string) { try { const base = process.env.NEXT_PUBLIC_SUPABASE_URL; return Boolean(base && new URL(value).origin === new URL(base).origin && new URL(value).pathname.includes("/storage/v1/object/public/product-media/")); } catch { return false; } }

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const context = await requireApiAdmin(); if ("error" in context) return context.error;
  const { id } = await params;
  const parsedId = z.string().uuid().safeParse(id);
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsedId.success || !parsed.success || parsed.data.images?.some((url) => !managed(url)) || (parsed.data.videoUrl && !managed(parsed.data.videoUrl))) return NextResponse.json({ message: "Check the product details and uploaded media." }, { status: 400 });
  const data = parsed.data;
  const update = {
    ...(data.name !== undefined ? { name: data.name, slug: slugify(data.name) } : {}),
    ...(data.description !== undefined ? { description: data.description } : {}), ...(data.categoryId !== undefined ? { category_id: data.categoryId } : {}),
    ...(data.price !== undefined ? { price: data.price } : {}), ...(data.discountPercent !== undefined ? { discount_percent: data.discountPercent } : {}),
    ...(data.stockQuantity !== undefined ? { stock_quantity: data.stockQuantity } : {}), ...(data.images !== undefined ? { images: data.images } : {}),
    ...(data.videoUrl !== undefined ? { video_url: data.videoUrl } : {}), ...(data.isFeatured !== undefined ? { is_featured: data.isFeatured } : {}),
    ...(data.isActive !== undefined ? { is_active: data.isActive } : {}),
  };
  const { data: product, error } = await context.admin.from("products").update(update).eq("id", id).select("id,name,slug").maybeSingle();
  if (error || !product) return NextResponse.json({ message: "Product could not be updated." }, { status: 400 });
  try { await writeAdminAudit(context.admin, context.user.id, "update", "products", id, { changedFields: Object.keys(update) }); }
  catch { return NextResponse.json({ message: "Product was updated, but the audit record could not be saved. Please contact support." }, { status: 503 }); }
  return NextResponse.json({ product });
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const context = await requireApiAdmin(); if ("error" in context) return context.error;
  const { id } = await params;
  const parsedId = z.string().uuid().safeParse(id);
  if (!parsedId.success) return NextResponse.json({ message: "Product could not be found." }, { status: 404 });
  const { data: product } = await context.admin.from("products").select("id,name").eq("id", id).maybeSingle();
  if (!product) return NextResponse.json({ message: "Product could not be found." }, { status: 404 });
  try { await writeAdminAudit(context.admin, context.user.id, "delete", "products", id, { name: product.name }); }
  catch { return NextResponse.json({ message: "Product could not be deleted because its audit record could not be written." }, { status: 503 }); }
  const { error } = await context.admin.from("products").delete().eq("id", id);
  if (error) return NextResponse.json({ message: "Product could not be deleted." }, { status: 400 });
  return NextResponse.json({ deleted: true });
}
