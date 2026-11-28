import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/supabase/require-api-admin";
export async function GET() {
  const ctx = await requireApiAdmin(); if ("error" in ctx) return ctx.error;
  const { data, error } = await ctx.admin.from("orders").select("id,order_number,user_id,status,subtotal,discount_amount,total,payment_method,payment_status,created_at,users(full_name),order_items(product_name_snapshot,price_snapshot,quantity)").order("created_at", { ascending: false }).limit(100);
  if (error) return NextResponse.json({ message: "Orders could not be loaded." }, { status: 503 });
  return NextResponse.json({ orders: data });
}
