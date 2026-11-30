import { SearchResults } from "@/components/search-results";
import { SiteFrame } from "@/components/site-frame";
import { createClient } from "@/lib/supabase/server";
import { hasVerifiedGoogleIdentity } from "@/lib/supabase/require-google-user";
export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
  return <SiteFrame signedIn={hasVerifiedGoogleIdentity(user)}><SearchResults initialQuery={q.slice(0, 80)} /></SiteFrame>;
}
