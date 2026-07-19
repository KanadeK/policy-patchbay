import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const ignored = new Set([
  "node_modules",
  ".git",
  "dist",
  "dist-release",
  "coverage",
]);
const candidate =
  /(?:api[_-]?key|secret|token|password)\s*[:=]\s*["'][A-Za-z0-9_\-/+=]{20,}["']/i;

async function scan(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const findings = [];
  for (const entry of entries) {
    if (ignored.has(entry.name)) continue;
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) findings.push(...(await scan(path)));
    if (entry.isFile()) {
      const content = await readFile(path, "utf8");
      if (candidate.test(content)) findings.push(path.slice(root.length + 1));
    }
  }
  return findings;
}

const findings = await scan(root);
if (findings.length)
  throw new Error(`Potential committed secret in: ${findings.join(", ")}`);
console.log("No secret-like assignments found.");
