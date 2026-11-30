import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { publicSiteOrigin } from "@/lib/public-site-url";

export async function GET(request: NextRequest) {
  const origin = publicSiteOrigin(request);
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const code = request.nextUrl.searchParams.get("code");
  const supabase = await createClient();
  const failure = () => NextResponse.redirect(new URL("/reset-password?link=invalid", origin));
  if (!supabase || ((!tokenHash || tokenHash.length > 256) && !code) || (tokenHash && code)) return failure();

  const result = tokenHash
    ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "recovery" })
    : await supabase.auth.exchangeCodeForSession(code!);
  if (result.error || !result.data.user) return failure();

  return NextResponse.redirect(new URL("/reset-password", origin));
}
