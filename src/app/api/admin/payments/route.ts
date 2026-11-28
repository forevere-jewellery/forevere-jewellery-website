import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/supabase/require-api-admin";
export async function GET() {
  const ctx = await requireApiAdmin(); if ("error" in ctx) return ctx.error;
  const { data, error } = await ctx.admin.from("payment_methods").select("*").order("name");
  if (error) return NextResponse.json({ message: "Payment methods could not be loaded." }, { status: 503 });
  return NextResponse.json({ methods: data });
}
