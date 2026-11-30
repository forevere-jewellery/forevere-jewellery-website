import "server-only";
import type { User } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/security";

const ADMIN_EMAIL = "foreverejewellery@gmail.com";

export function hasVerifiedGoogleIdentity(user: User | null): user is User {
  if (!user?.email_confirmed_at) return false;
  const metadata = user.app_metadata as { provider?: unknown; providers?: unknown } | undefined;
  const providers = Array.isArray(metadata?.providers) ? metadata.providers : [];
  return metadata?.provider === "google" || providers.includes("google");
}

export function isStoreAdmin(user: User | null): user is User {
  return hasVerifiedGoogleIdentity(user) && user.email?.trim().toLowerCase() === ADMIN_EMAIL;
}

export async function requireGoogleUser(returnTo: string) {
  const supabase = await createClient();
  const loginUrl = `/login?next=${encodeURIComponent(safeNextPath(returnTo, "/"))}`;
  if (!supabase) redirect(`${loginUrl}&error=configuration`);
  const { data: { user } } = await supabase.auth.getUser();
  if (!hasVerifiedGoogleIdentity(user)) redirect(loginUrl);
  return { supabase, user };
}

export async function requireApiGoogleUser() {
  const supabase = await createClient();
  if (!supabase) return { error: NextResponse.json({ message: "Account service is not configured." }, { status: 503 }) } as const;
  const { data: { user } } = await supabase.auth.getUser();
  if (!hasVerifiedGoogleIdentity(user)) return { error: NextResponse.json({ message: "Sign in with Google to continue." }, { status: 401 }) } as const;
  return { supabase, user } as const;
}
