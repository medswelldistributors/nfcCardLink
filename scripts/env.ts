import fs from "node:fs";
import path from "node:path";

/** Loads .env.local, but only for keys that are not already set: command-line values must win. */
export function loadEnvLocal() {
  const file = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(file)) return;
  const before = { ...process.env };
  process.loadEnvFile(file);
  for (const [k, v] of Object.entries(before)) process.env[k] = v;
}
