import { NextResponse } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/security";
import { requireApiAdmin, writeAdminAudit } from "@/lib/supabase/require-api-admin";

const productSchema = z.object({
  name: z.string().trim().min(2).max(160), description: z.string().trim().max(8000).default(""),
  categoryId: z.string().uuid().nullable().optional(), price: z.number().finite().min(0).max(100000000),
  discountPercent: z.number().finite().min(0).max(100).default(0), stockQuantity: z.number().int().min(0).max(1000000),
  images: z.array(z.string().url()).max(12).default([]), videoUrl: z.string().url().nullable().optional(),
  isFeatured: z.boolean().default(false), isActive: z.boolean().default(true),
});
const slugify = (value: string) => value.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 150);
function isManagedUrl(value: string) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  try { return Boolean(supabaseUrl && new URL(value).origin === new URL(supabaseUrl).origin && new URL(value).pathname.includes("/storage/v1/object/public/product-media/")); }
  catch { return false; }
}

export async function GET() {
  const context = await requireApiAdmin();
  if ("error" in context) return context.error;
  const { data, error } = await context.admin.from("products").select("*, categories(name)").order("created_at", { ascending: false });
  if (error) return NextResponse.json({ message: "Products could not be loaded." }, { status: 503 });
  return NextResponse.json({ products: data });
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const context = await requireApiAdmin();
  if ("error" in context) return context.error;
  const parsed = productSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || parsed.data.images.some((url) => !isManagedUrl(url)) || (parsed.data.videoUrl && !isManagedUrl(parsed.data.videoUrl))) return NextResponse.json({ message: "Check the product details and uploaded media." }, { status: 400 });
  const data = parsed.data;
  const { data: product, error } = await context.admin.from("products").insert({
    name: data.name, slug: slugify(data.name), description: data.description, category_id: data.categoryId ?? null,
    price: data.price, discount_percent: data.discountPercent, stock_quantity: data.stockQuantity,
    images: data.images, video_url: data.videoUrl ?? null, is_featured: data.isFeatured, is_active: data.isActive,
  }).select("id,name,slug").single();
  if (error || !product) return NextResponse.json({ message: "Product could not be saved. Check for a duplicate product name." }, { status: 400 });
  try { await writeAdminAudit(context.admin, context.user.id, "create", "products", product.id, { name: product.name }); }
  catch { await context.admin.from("products").delete().eq("id", product.id); return NextResponse.json({ message: "Product was not saved because its audit record could not be written." }, { status: 503 }); }
  return NextResponse.json({ product }, { status: 201 });
}
