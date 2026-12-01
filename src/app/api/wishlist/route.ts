import { NextResponse } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/security";
import { enforceRateLimit } from "@/lib/rate-limit";
import { requireApiGoogleUser } from "@/lib/supabase/require-google-user";

const productIdSchema = z.object({ productId: z.string().uuid() });

export async function GET() {
  const ctx = await requireApiGoogleUser();
  if ("error" in ctx) return ctx.error;
  const { data, error } = await ctx.supabase
    .from("wishlist_items")
    .select("product_id,created_at,products(id,slug,name,price,discount_percent,images)")
    .eq("user_id", ctx.user.id)
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ message: "Your wishlist could not be loaded." }, { status: 503 });
  return NextResponse.json({ items: data ?? [] }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const ctx = await requireApiGoogleUser();
  if ("error" in ctx) return ctx.error;
  const rateLimit = await enforceRateLimit(request, "wishlist-write", ctx.user.id, 60, 60, 60, "Too many wishlist changes. Please wait before trying again.");
  if (rateLimit) return rateLimit;
  const parsed = productIdSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Choose a valid piece." }, { status: 400 });
  const { data: product } = await ctx.supabase.from("products").select("id").eq("id", parsed.data.productId).eq("is_active", true).maybeSingle();
  if (!product) return NextResponse.json({ message: "This piece is no longer available." }, { status: 404 });
  const { error } = await ctx.supabase.from("wishlist_items").insert({ user_id: ctx.user.id, product_id: product.id });
  if (error && error.code !== "23505") return NextResponse.json({ message: "This piece could not be saved." }, { status: 503 });
  return NextResponse.json({ saved: true });
}

export async function DELETE(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const ctx = await requireApiGoogleUser();
  if ("error" in ctx) return ctx.error;
  const rateLimit = await enforceRateLimit(request, "wishlist-write", ctx.user.id, 60, 60, 60, "Too many wishlist changes. Please wait before trying again.");
  if (rateLimit) return rateLimit;
  const parsed = productIdSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Choose a valid piece." }, { status: 400 });
  const { error } = await ctx.supabase.from("wishlist_items").delete().eq("user_id", ctx.user.id).eq("product_id", parsed.data.productId);
  if (error) return NextResponse.json({ message: "This piece could not be removed." }, { status: 503 });
  return NextResponse.json({ saved: false });
}
