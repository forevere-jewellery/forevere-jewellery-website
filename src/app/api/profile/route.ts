import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { isSameOriginRequest } from "@/lib/security";

const profileSchema = z.object({ fullName: z.string().trim().min(2).max(120), phone: z.string().trim().max(20).refine((value) => value === "" || /^\+[1-9]\d{7,14}$/.test(value), "Use international phone format including + and country code.") });

export async function PATCH(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const parsed = profileSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Check your name and phone number." }, { status: 400 });
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ message: "Account service is unavailable." }, { status: 503 });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ message: "Sign in to update your profile." }, { status: 401 });
  const { data: current, error: readError } = await supabase.from("users").select("phone,phone_verified").eq("id", user.id).maybeSingle();
  if (readError || !current) return NextResponse.json({ message: "Your profile could not be loaded." }, { status: 503 });
  const phone = parsed.data.phone || null;
  const phoneVerified = phone && phone === current.phone ? current.phone_verified : false;
  const { error } = await createAdminClient().from("users").update({ full_name: parsed.data.fullName, phone, phone_verified: phoneVerified }).eq("id", user.id);
  if (error) return NextResponse.json({ message: "Your profile could not be saved." }, { status: 503 });
  return NextResponse.json({ message: "Your profile has been updated.", phoneVerified: Boolean(phoneVerified) });
}
