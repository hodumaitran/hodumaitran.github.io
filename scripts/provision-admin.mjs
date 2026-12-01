// Provision (or promote) a CMS administrator. Idempotent.
//
//   Local :  $env:ADMIN_EMAIL="you@example.com"; $env:ADMIN_PASSWORD="<12+ chars>"
//            npm run admin:provision -- --local
//   Remote:  also set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the shell
//            (never in a committed file) and omit --local.
//
// The password is read from the environment only, is never printed, and an
// existing user's password is NOT changed unless --reset-password is passed.
import { createClient } from "@supabase/supabase-js";
import { getLocalSupabase } from "./lib/local-supabase.mjs";

const args = new Set(process.argv.slice(2));
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;

function fail(msg) {
  console.error(`provision-admin: ${msg}`);
  process.exit(1);
}

if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fail("ADMIN_EMAIL is missing or invalid.");
if (!password || password.length < 12) fail("ADMIN_PASSWORD must be set and at least 12 characters.");

let url, serviceKey;
if (args.has("--local")) {
  const local = getLocalSupabase();
  url = local.url;
  serviceKey = local.serviceRoleKey;
} else {
  url = process.env.SUPABASE_URL;
  serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) fail("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required without --local.");
}

const admin = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function findUserByEmail(target) {
  for (let page = 1; page < 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) fail(error.message);
    const hit = data.users.find((u) => u.email?.toLowerCase() === target);
    if (hit) return hit;
    if (data.users.length < 200) return null;
  }
  return null;
}

let user = await findUserByEmail(email);
if (!user) {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) fail(error.message);
  user = data.user;
  console.log("Created auth user.");
} else if (args.has("--reset-password")) {
  const { error } = await admin.auth.admin.updateUserById(user.id, { password });
  if (error) fail(error.message);
  console.log("Password updated.");
} else {
  console.log("Auth user already exists (password unchanged).");
}

const { error } = await admin
  .from("admin_users")
  .upsert({ user_id: user.id }, { onConflict: "user_id" });
if (error) fail(error.message);
console.log(`Administrator ready: ${email}`);
