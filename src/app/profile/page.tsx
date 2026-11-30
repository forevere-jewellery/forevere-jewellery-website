import { SiteFrame } from "@/components/site-frame";
import { ProfileSettings } from "@/components/profile-settings";
import { requireGoogleUser } from "@/lib/supabase/require-google-user";

export default async function ProfilePage() {
  const { supabase, user } = await requireGoogleUser("/profile");
  const { data: profile } = await supabase.from("users").select("full_name,phone,phone_verified,loyalty_points").eq("id", user.id).maybeSingle();
  return <SiteFrame signedIn><main className="content-page profile-page"><p className="eyebrow">YOUR FOREVERE</p><h1>My account</h1><p className="content-intro">Welcome back{profile?.full_name ? `, ${profile.full_name}` : ""}. Update your details, share feedback, or view your orders.</p><ProfileSettings email={user.email ?? ""} fullName={profile?.full_name ?? ""} phone={profile?.phone ?? ""} phoneVerified={profile?.phone_verified ?? false} points={profile?.loyalty_points ?? 0} /></main></SiteFrame>;
}
