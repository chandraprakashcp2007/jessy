// Runs `next lint` with this app's node_modules on NODE_PATH. eslint-config-next is
// hoisted to the repo root while `next` stays in apps/web, so the plugin cannot find
// next's bundled parser without this.
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const result = spawnSync("npx", ["next", "lint", ...process.argv.slice(2)], {
  cwd: appDir,
  stdio: "inherit",
  shell: true,
  env: { ...process.env, NODE_PATH: join(appDir, "node_modules") },
});
process.exit(result.status ?? 1);
