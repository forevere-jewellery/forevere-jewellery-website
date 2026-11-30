import { AuthForm } from "@/components/auth-form";
import { createClient } from "@/lib/supabase/server";

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ link?: string | string[] }> }) {
  const { link } = await searchParams;
  const supabase = await createClient();

  if (!supabase) {
    return <AuthForm initialMode="forgot" initialMessage="Password recovery is unavailable right now. Please try again later." />;
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    const message = link
      ? "That reset link is invalid or expired. Request a fresh link to continue."
      : "Open a valid password reset link from your email, or request a fresh one below.";
    return <AuthForm initialMode="forgot" initialMessage={message} />;
  }

  const { data: profile } = await supabase.from("users").select("role").eq("id", user.id).maybeSingle();
  return <AuthForm initialMode="reset" resetEmail={user.email ?? ""} resetIsAdmin={profile?.role === "admin"} />;
}
