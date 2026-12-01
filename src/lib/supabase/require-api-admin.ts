import "server-only";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { enforceRateLimit } from "@/lib/rate-limit";
import { isStoreAdmin } from "@/lib/supabase/require-google-user";

export async function requireApiAdmin() {
  const supabase = await createClient();
  if (!supabase) return { error: NextResponse.json({ message: "Admin service is not configured." }, { status: 503 }) } as const;
  const { data: { user } } = await supabase.auth.getUser();
  if (!isStoreAdmin(user)) return { error: NextResponse.json({ message: "Access denied." }, { status: 403 }) } as const;
  const rateLimitRequest = new Request("https://admin-rate-limit.invalid", { headers: { "x-real-ip": "admin-api" } });
  const rateLimit = await enforceRateLimit(rateLimitRequest, "admin-api", user.id, 300, 60, 60, "Too many admin requests. Please wait before trying again.");
  if (rateLimit) return { error: rateLimit } as const;
  try { return { admin: createAdminClient(), user } as const; }
  catch { return { error: NextResponse.json({ message: "Admin service is not configured." }, { status: 503 }) } as const; }
}

export async function writeAdminAudit(admin: ReturnType<typeof createAdminClient>, adminId: string, action: string, tableName: string, recordId: string | null, details: Record<string, unknown>) {
  const { error } = await admin.from("admin_audit_log").insert({ admin_id: adminId, action, table_name: tableName, record_id: recordId, details });
  if (error) throw new Error("Audit record could not be saved.");
}
