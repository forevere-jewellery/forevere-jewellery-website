import { NextResponse } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/security";
import { enforceRateLimit } from "@/lib/rate-limit";
import { requireApiGoogleUser } from "@/lib/supabase/require-google-user";
export async function GET() {
  const ctx = await requireApiGoogleUser(); if ("error" in ctx) return ctx.error;
  const { data, error } = await ctx.supabase.from("addresses").select("*").eq("user_id", ctx.user.id).order("is_default", { ascending: false });
  if (error) return NextResponse.json({ message: "Addresses could not be loaded." }, { status: 503 });
  return NextResponse.json({ addresses: data });
}
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const ctx = await requireApiGoogleUser(); if ("error" in ctx) return ctx.error;
  const rateLimit = await enforceRateLimit(request, "addresses-write", ctx.user.id, 10, 60, 60, "Too many address changes. Please wait before trying again.");
  if (rateLimit) return rateLimit;
  const parsed = z.object({ label: z.string().trim().min(1).max(50).default("Home"), fullName: z.string().trim().min(2).max(120), phone: z.string().trim().regex(/^\+?[0-9 ()-]{8,20}$/), line1: z.string().trim().min(3).max(200), line2: z.string().trim().max(200).optional().default(""), city: z.string().trim().min(2).max(80), state: z.string().trim().min(2).max(80), pincode: z.string().trim().regex(/^\d{6}$/), isDefault: z.boolean().default(false) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Check the address details and try again." }, { status: 400 });
  const address = parsed.data;
  const { data, error } = await ctx.supabase.rpc("save_address", { p_label: address.label, p_full_name: address.fullName, p_phone: address.phone, p_line1: address.line1, p_line2: address.line2, p_city: address.city, p_state: address.state, p_pincode: address.pincode, p_is_default: address.isDefault });
  if (error) return NextResponse.json({ message: "Address could not be saved." }, { status: 400 });
  const saved = Array.isArray(data) ? data[0] : data;
  return NextResponse.json({ address: saved }, { status: 201 });
}
