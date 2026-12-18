import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";
const root = process.cwd();
const skip = new Set(["node_modules", ".git", "dist", ".next", ".vinext", ".wrangler", "outputs", "coverage"]);
const forbiddenNames = [new RegExp("\\.env(?:\\..+)?$"), new RegExp("\\.dev\\.vars(?:\\..+)?$"), /\.(?:pem|key|sqlite|sqlite3|db|zip|tar|gz)$/i];
const patterns = [
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /(?:ghp_|github_pat_)[A-Za-z0-9_]{20,}/,
  /\bsk-[A-Za-z0-9_-]{20,}/,
  /\bappgprj_[a-f0-9]{20,}/,
  /\/Users\/[^/\s]+\//,
  /[A-Za-z0-9.-]+\.chatgpt\.site/,
];
const problems = [];
async function scan(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (skip.has(entry.name)) continue;
    const path = join(dir, entry.name);
    if (entry.isSymbolicLink()) { problems.push(relative(root, path) + ": unexpected symlink"); continue; }
    if (entry.isDirectory()) { await scan(path); continue; }
    if (forbiddenNames.some(pattern => pattern.test(entry.name)) && !entry.name.endsWith(".example")) problems.push(relative(root, path) + ": local data or secret file");
    const content = await readFile(path, "utf8");
    if (patterns.some(pattern => pattern.test(content))) problems.push(relative(root, path) + ": possible private configuration");
  }
}
await scan(root);
if (problems.length) { console.error(problems.join("\n")); process.exitCode = 1; }
else console.log("Privacy checks passed: no local data, secret files, private site IDs, or absolute user paths found.");
