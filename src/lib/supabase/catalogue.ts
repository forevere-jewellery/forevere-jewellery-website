import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function createCatalogueReadClient() {
  try {
    // Storefront callers select only public catalogue data and active products.
    return createAdminClient();
  } catch {
    return createClient();
  }
}
