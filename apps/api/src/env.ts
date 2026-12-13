// Minimal .env loader.
//
// The API has no dotenv/config dependency, so nothing used to read `.env` files at all:
// AI_API_KEY, RAZORPAY_KEY_ID and friends only worked if they were exported in the shell.
// This fills process.env from the first .env file it finds and never overrides variables
// that are already set, so `PORT=4000 npm run dev` still wins over the file.
import { existsSync, readFileSync } from "fs";
import { resolve } from "path";

function parseEnv(contents: string): Record<string, string> {
  const values: Record<string, string> = {};

  for (const rawLine of contents.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const eq = line.indexOf("=");
    if (eq === -1) continue;

    const key = line.slice(0, eq).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;

    let value = line.slice(eq + 1).trim();
    const quoted =
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"));
    if (quoted && value.length >= 2) {
      value = value.slice(1, -1);
    } else {
      // Strip trailing comments on unquoted values: KEY=value # note
      const hash = value.indexOf(" #");
      if (hash !== -1) value = value.slice(0, hash).trim();
    }

    values[key] = value;
  }

  return values;
}

const candidates = [
  // When started from apps/api
  resolve(process.cwd(), ".env"),
  // When started from the repo root via workspaces
  resolve(process.cwd(), "apps/api/.env"),
  // When running the compiled output in apps/api/dist
  resolve(__dirname, "..", ".env"),
  resolve(__dirname, "..", "..", ".env"),
  resolve(__dirname, "..", "..", "..", ".env"),
];

let loaded: string | null = null;

for (const file of candidates) {
  if (!existsSync(file)) continue;
  const parsed = parseEnv(readFileSync(file, "utf8"));
  for (const [key, value] of Object.entries(parsed)) {
    if (process.env[key] === undefined) process.env[key] = value;
  }
  loaded = file;
  break;
}

/** Path of the .env file that was applied, or null when only the shell environment is used. */
export const ENV_FILE_LOADED = loaded;
