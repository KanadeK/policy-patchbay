import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { execFileSync } from "node:child_process";

const root = resolve(import.meta.dirname, "..");
const run = (command, args, allowFailure = false) => {
  try {
    return execFileSync(command, args, {
      cwd: root,
      encoding: "utf8",
      shell: process.platform === "win32",
    }).trim();
  } catch (error) {
    if (allowFailure && typeof error.stdout === "string")
      return error.stdout.trim();
    throw error;
  }
};
const manifest = JSON.parse(
  await readFile(resolve(root, "package.json"), "utf8"),
);
const changelog = await readFile(resolve(root, "CHANGELOG.md"), "utf8");
if (run("git", ["status", "--porcelain"]))
  throw new Error("Release check requires a clean Git worktree.");
if (!changelog.includes(`## [${manifest.version}]`))
  throw new Error("CHANGELOG version does not match package.json.");
if (!existsSync(resolve(root, "dist-release/SHA256SUMS.txt")))
  throw new Error(
    "Missing release checksum manifest. Run npm run package first.",
  );
const marker = new RegExp(
  ["TO", "DO"].join("") +
    "|FIX" +
    "ME|Not" +
    "Implemented|place" +
    "holder|coming soon|lorem ipsum",
  "i",
);
const tracked = run(
  "git",
  ["grep", "-nE", marker.source, "--", ":!docs/ROADMAP.md"],
  true,
);
if (tracked) throw new Error(`Forbidden delivery marker found:\n${tracked}`);
run("npm", ["run", "lint"]);
run("npm", ["run", "typecheck"]);
run("npm", ["run", "test"]);
console.log(`Release check passed for v${manifest.version}.`);
