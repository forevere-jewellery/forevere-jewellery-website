import { NextResponse } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/security";
import { enforceRateLimit } from "@/lib/rate-limit";
import { requireApiGoogleUser } from "@/lib/supabase/require-google-user";
export async function GET() {
  const ctx = await requireApiGoogleUser();
  if ("error" in ctx) return ctx.error;
  const { data: cart } = await ctx.supabase.from("carts").select("id").eq("user_id", ctx.user.id).maybeSingle();
  if (!cart) return NextResponse.json({ items: [], count: 0 });
  const { data, error } = await ctx.supabase.from("cart_items").select("id,quantity,products(id,slug,name,price,discount_percent,stock_quantity,images,is_active)").eq("cart_id", cart.id);
  if (error) return NextResponse.json({ message: "Your bag could not be loaded." }, { status: 503 });
  const items = (data ?? []).flatMap((item) => {
    const product = Array.isArray(item.products) ? item.products[0] : item.products;
    return product?.is_active ? [{ id: item.id, quantity: item.quantity, products: product }] : [];
  });
  return NextResponse.json({ items, count: items.reduce((sum, item) => sum + item.quantity, 0) });
}
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const ctx = await requireApiGoogleUser(); if ("error" in ctx) return ctx.error;
  const rateLimit = await enforceRateLimit(request, "cart-write", ctx.user.id, 60, 60, 60, "Too many bag changes. Please wait before trying again.");
  if (rateLimit) return rateLimit;
  const parsed = z.object({ productId: z.string().uuid(), quantity: z.number().int().min(1).max(50).default(1) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Choose a valid quantity." }, { status: 400 });
  const { data, error } = await ctx.supabase.rpc("add_to_cart", { p_product_id: parsed.data.productId, p_quantity: parsed.data.quantity });
  if (error) return NextResponse.json({ message: "That quantity is not available right now." }, { status: 409 });
  return NextResponse.json({ count: data });
}
export async function PATCH(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const ctx = await requireApiGoogleUser(); if ("error" in ctx) return ctx.error;
  const rateLimit = await enforceRateLimit(request, "cart-write", ctx.user.id, 60, 60, 60, "Too many bag changes. Please wait before trying again.");
  if (rateLimit) return rateLimit;
  const parsed = z.object({ productId: z.string().uuid(), quantity: z.number().int().min(1).max(50) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Choose a valid quantity." }, { status: 400 });
  const { data, error } = await ctx.supabase.rpc("set_cart_quantity", { p_product_id: parsed.data.productId, p_quantity: parsed.data.quantity });
  if (error) return NextResponse.json({ message: "That quantity is not available right now." }, { status: 409 });
  return NextResponse.json({ count: data });
}
export async function DELETE(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const ctx = await requireApiGoogleUser(); if ("error" in ctx) return ctx.error;
  const rateLimit = await enforceRateLimit(request, "cart-write", ctx.user.id, 60, 60, 60, "Too many bag changes. Please wait before trying again.");
  if (rateLimit) return rateLimit;
  const parsed = z.object({ productId: z.string().uuid() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Choose a valid item." }, { status: 400 });
  const { data, error } = await ctx.supabase.rpc("remove_from_cart", { p_product_id: parsed.data.productId });
  if (error) return NextResponse.json({ message: "That item could not be removed." }, { status: 400 });
  return NextResponse.json({ count: data });
}
