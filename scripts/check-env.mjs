// Runs before every build. Names everything that is missing at once, and never prints a value.
import { config } from "dotenv";

config({ path: [".env.local", ".env"], quiet: true });
const missing = (names) => names.filter((name) => !process.env[name]?.trim());

const core = missing(["DATABASE_URL", "NEON_AUTH_BASE_URL", "NEON_AUTH_COOKIE_SECRET"]);
const storage = missing(["AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY", "AWS_ENDPOINT_URL_S3", "AWS_REGION"]);
// A build works without storage, but a real website would have no pictures.
const stop = process.env.VERCEL ? [...core, ...storage] : core;

if (stop.length) {
  const where = process.env.VERCEL
    ? "Add them in Vercel under Settings, Environment Variables, then redeploy. The steps are in docs/DEPLOYMENT.md."
    : "Add them to .env.local. See docs/ENVIRONMENT.md.";
  console.error(`\nThe build cannot start. These settings are missing:\n${stop.map((name) => `  - ${name}`).join("\n")}\n${where}\n`);
  process.exit(1);
}
if (storage.length) console.warn(`Pictures will not work: ${storage.join(", ")} missing.`);
