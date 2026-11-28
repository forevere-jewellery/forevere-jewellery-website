import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";

const root = process.cwd();
const excluded = new Set([".git", ".next", "node_modules", ".env.local", ".env.production", ".env.development"]);
const patterns = [
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /\b(?:sb_secret|sk_live|sk_test)_[A-Za-z0-9]{16,}/,
  /^\s*(?:SUPABASE_SERVICE_ROLE_KEY|ADMIN_INITIAL_PASSWORD|GOOGLE_CLIENT_SECRET|STRIPE_SECRET_KEY)\s*=\s*[^\s#]{8,}/im,
];
const findings = [];

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (excluded.has(entry.name)) continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) { await walk(path); continue; }
    if (!entry.isFile() || entry.name === ".env.example") continue;
    const content = await readFile(path, "utf8").catch(() => "");
    for (const pattern of patterns) if (pattern.test(content)) findings.push(relative(root, path));
  }
}

await walk(root);
if (findings.length) {
  console.error(`Possible secret pattern found in ${[...new Set(findings)].length} file(s): ${[...new Set(findings)].join(", ")}`);
  process.exitCode = 1;
} else {
  console.log("Secret scan passed. No likely credentials were found in project files.");
}
