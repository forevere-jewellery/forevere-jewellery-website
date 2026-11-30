import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isStoreAdmin } from "@/lib/supabase/require-google-user";

export async function requireAdmin() {
  const supabase = await createClient();
  if (!supabase) redirect("/admin/login?error=configuration");
  const { data: { user } } = await supabase.auth.getUser();
  if (!isStoreAdmin(user)) redirect("/admin/login?error=access-denied");
  return { supabase, user };
}
