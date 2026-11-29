import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit, clearRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { emailSchema, isSameOriginRequest } from "@/lib/security";

async function audit(admin: ReturnType<typeof createAdminClient>, action: string, adminId: string | null, email: string) {
  await admin.from("admin_audit_log").insert({ admin_id: adminId, action, table_name: "auth", details: { email } });
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const parsed = z.object({ email: emailSchema, password: z.string().min(1).max(72) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Admin sign in failed." }, { status: 400 });
  let admin: ReturnType<typeof createAdminClient>;
  try { admin = createAdminClient(); } catch { return NextResponse.json({ message: "Admin sign in is not configured yet." }, { status: 503 }); }
  const rateLimit = rateLimitResponse(await checkRateLimit(request, "admin-login", parsed.data.email, 5, 900, 600), "Too many attempts. Please wait before trying again.");
  if (rateLimit) {
    await audit(admin, "login_rate_limited", null, parsed.data.email);
    return rateLimit;
  }
  const configuredAdminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!configuredAdminEmail || parsed.data.email.toLowerCase() !== configuredAdminEmail) {
    await audit(admin, "login_denied_unapproved_email", null, parsed.data.email);
    return NextResponse.json({ message: "Email or password is incorrect." }, { status: 401 });
  }
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ message: "Admin sign in is not configured yet." }, { status: 503 });
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) {
    await audit(admin, "login_failed", null, parsed.data.email);
    return NextResponse.json({ message: "Email or password is incorrect." }, { status: 401 });
  }
  const { data: profile } = await supabase.from("users").select("role").eq("id", data.user.id).maybeSingle();
  if (profile?.role !== "admin") {
    await supabase.auth.signOut();
    await audit(admin, "login_denied_non_admin", null, parsed.data.email);
    return NextResponse.json({ message: "Access denied." }, { status: 403 });
  }
  await audit(admin, "login_success", data.user.id, parsed.data.email);
  await clearRateLimit(request, "admin-login", parsed.data.email);
  return NextResponse.json({ message: "Signed in.", next: "/admin" });
}
