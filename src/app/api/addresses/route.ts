import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSameOriginRequest } from "@/lib/security";

async function getSignedClient() {
  const supabase = await createClient(); if (!supabase) return null;
  const { data: { user } } = await supabase.auth.getUser(); return user ? { supabase, user } : null;
}
export async function GET() {
  const ctx = await getSignedClient(); if (!ctx) return NextResponse.json({ message: "Sign in to manage addresses." }, { status: 401 });
  const { data, error } = await ctx.supabase.from("addresses").select("*").eq("user_id", ctx.user.id).order("is_default", { ascending: false });
  if (error) return NextResponse.json({ message: "Addresses could not be loaded." }, { status: 503 });
  return NextResponse.json({ addresses: data });
}
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const parsed = z.object({ label: z.string().trim().min(1).max(50).default("Home"), fullName: z.string().trim().min(2).max(120), phone: z.string().trim().regex(/^\+?[0-9 ()-]{8,20}$/), line1: z.string().trim().min(3).max(200), line2: z.string().trim().max(200).optional().default(""), city: z.string().trim().min(2).max(80), state: z.string().trim().min(2).max(80), pincode: z.string().trim().regex(/^\d{6}$/), isDefault: z.boolean().default(false) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Check the address details and try again." }, { status: 400 });
  const ctx = await getSignedClient(); if (!ctx) return NextResponse.json({ message: "Sign in to save an address." }, { status: 401 });
  const address = parsed.data;
  const { data, error } = await ctx.supabase.rpc("save_address", { p_label: address.label, p_full_name: address.fullName, p_phone: address.phone, p_line1: address.line1, p_line2: address.line2, p_city: address.city, p_state: address.state, p_pincode: address.pincode, p_is_default: address.isDefault });
  if (error) return NextResponse.json({ message: "Address could not be saved." }, { status: 400 });
  const saved = Array.isArray(data) ? data[0] : data;
  return NextResponse.json({ address: saved }, { status: 201 });
}
