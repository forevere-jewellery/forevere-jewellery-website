import "server-only";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function requireApiAdmin() {
  const supabase = await createClient();
  if (!supabase) return { error: NextResponse.json({ message: "Admin service is not configured." }, { status: 503 }) } as const;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: NextResponse.json({ message: "Sign in is required." }, { status: 401 }) } as const;
  const { data: profile } = await supabase.from("users").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "admin") return { error: NextResponse.json({ message: "Access denied." }, { status: 403 }) } as const;
  try { return { admin: createAdminClient(), user } as const; }
  catch { return { error: NextResponse.json({ message: "Admin service is not configured." }, { status: 503 }) } as const; }
}

export async function writeAdminAudit(admin: ReturnType<typeof createAdminClient>, adminId: string, action: string, tableName: string, recordId: string | null, details: Record<string, unknown>) {
  const { error } = await admin.from("admin_audit_log").insert({ admin_id: adminId, action, table_name: tableName, record_id: recordId, details });
  if (error) throw new Error("Audit record could not be saved.");
}
