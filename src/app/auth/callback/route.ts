import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/security";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = safeNextPath(request.nextUrl.searchParams.get("next"), "/");
  const isPasswordRecovery = next.split("?", 1)[0] === "/reset-password";
  const supabase = await createClient();
  const invalidDestination = new URL(isPasswordRecovery ? "/reset-password?link=invalid" : "/login?error=verification", request.url);
  if (!supabase || !code) return NextResponse.redirect(invalidDestination);
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(invalidDestination);
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    const { data: profile } = await supabase.from("users").select("role").eq("id", user.id).maybeSingle();
    if (profile?.role === "admin" && !isPasswordRecovery) {
      await supabase.auth.signOut();
      return NextResponse.redirect(new URL("/login?error=access-denied", request.url));
    }
  }
  return NextResponse.redirect(new URL(next, request.url));
}
