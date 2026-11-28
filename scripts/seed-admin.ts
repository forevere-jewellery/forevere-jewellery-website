import { createClient } from "@supabase/supabase-js";

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_INITIAL_PASSWORD;
  if (!url || !serviceRoleKey || !email || !password) {
    throw new Error("Admin seed requires Supabase server settings in .env.local.");
  }

  const supabase = createClient(url, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } });
  let userId: string | undefined;
  for (let page = 1; !userId; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error("Could not read Supabase Auth users.");
    userId = data.users.find((user) => user.email?.toLowerCase() === email.toLowerCase())?.id;
    if (data.users.length < 1000) break;
  }

  if (userId) {
    const { error } = await supabase.auth.admin.updateUserById(userId, { password, email_confirm: true });
    if (error) throw new Error(`Could not update the admin account in Supabase Auth: ${error.message}`);
  } else {
    const { data, error } = await supabase.auth.admin.createUser({ email, password, email_confirm: true });
    if (error || !data.user) throw new Error(`Could not create the admin account in Supabase Auth${error?.message ? `: ${error.message}` : "."}`);
    userId = data.user.id;
  }

  const { error: roleError } = await supabase.from("users").upsert({ id: userId, role: "admin", referral_code: `ADMIN${userId.slice(0, 8).toUpperCase()}` }, { onConflict: "id" });
  if (roleError) throw new Error(`Auth account exists, but its admin profile could not be saved: ${roleError.message}`);
  process.stdout.write("Admin account seed completed.\n");
}

main().catch((error: unknown) => {
  process.stderr.write(error instanceof Error ? `${error.message}\n` : "Admin account seed failed.\n");
  process.exitCode = 1;
});
