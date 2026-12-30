// Creates the first Super Admin: npm run admin:create -- person@example.org "Their Name"
// Needs the Neon CLI, signed in. No password is created, printed or stored here.
import { execFileSync } from "node:child_process";
import { config } from "dotenv";
import pg from "pg";

config({ path: [".env.local", ".env"], quiet: true });
const [email, name] = [process.argv[2]?.trim().toLowerCase(), process.argv[3]?.trim()];
if (!/^[^\s@"&|<>^%]+@[^\s@"&|<>^%]+\.[a-z]{2,}$/.test(email ?? "") || !/^[\p{L}\p{M}' .-]{2,100}$/u.test(name ?? "")) {
  console.error('Usage: npm run admin:create -- person@example.org "Their Name"');
  process.exit(1);
}

const win = process.platform === "win32";
const neon = (...args) =>
  execFileSync("neon", win ? args.map((a) => `"${a}"`) : args, { shell: win, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });

const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
try {
  const existing = await db.query(`select 1 from "Staff" where role = 'SUPER_ADMIN' and not disabled`);
  if (existing.rowCount) throw new Error("A Super Admin already exists. Add more people from the Staff page.");
  const find = async () => (await db.query("select id from neon_auth.user where lower(email) = $1", [email])).rows[0]?.id;
  if (!(await find())) neon("neon-auth", "user", "create", "--email", email, "--name", name);
  const id = await find();
  if (!id) throw new Error("Neon did not create the login.");
  neon("neon-auth", "user", "set-role", id, "--roles", "admin");
  await db.query(
    `insert into "Staff" (id, "authUserId", email, name, role, "updatedAt") values ($1, $2, $3, $4, 'SUPER_ADMIN', now())
     on conflict (email) do update set "authUserId" = $2, role = 'SUPER_ADMIN', disabled = false, "updatedAt" = now()`,
    [crypto.randomUUID(), id, email, name],
  );
  console.log(`Done. ${name} can now open /admin/set-password on the site and enter ${email}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
