import { createHash } from "node:crypto";
import { createWriteStream } from "node:fs";
import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { execFileSync } from "node:child_process";
import archiver from "archiver";

const root = resolve(import.meta.dirname, "..");
const manifest = JSON.parse(
  await readFile(resolve(root, "package.json"), "utf8"),
);
const output = resolve(root, "dist-release");
const slug = manifest.name;
const version = manifest.version;
execFileSync("npm", ["run", "build"], {
  cwd: root,
  stdio: "inherit",
  shell: process.platform === "win32",
});
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp(resolve(root, "dist"), resolve(output, `${slug}-${version}-web`), {
  recursive: true,
});
await cp(
  resolve(root, "examples/kubernetes-conflicts.json"),
  resolve(output, `${slug}-${version}-sample.json`),
);
const archivePath = resolve(output, `${slug}-${version}-examples.zip`);
const archive = archiver("zip", { zlib: { level: 9 } });
const stream = createWriteStream(archivePath);
archive.directory(resolve(root, "examples"), "examples");
archive.append(await readFile(resolve(root, "README.md")), {
  name: "README.md",
});
archive.pipe(stream);
await archive.finalize();
await new Promise((resolveArchive, rejectArchive) => {
  stream.on("close", resolveArchive);
  stream.on("error", rejectArchive);
});
const webArchivePath = resolve(output, `${slug}-${version}-web.zip`);
const webArchive = archiver("zip", { zlib: { level: 9 } });
const webStream = createWriteStream(webArchivePath);
webArchive.directory(resolve(root, "dist"), `${slug}-${version}-web`);
webArchive.pipe(webStream);
await webArchive.finalize();
await new Promise((resolveArchive, rejectArchive) => {
  webStream.on("close", resolveArchive);
  webStream.on("error", rejectArchive);
});
const assets = await readdir(output, { withFileTypes: true });
const files = assets
  .filter((entry) => entry.isFile())
  .map((entry) => entry.name)
  .sort();
const sums = await Promise.all(
  files.map(
    async (name) =>
      `${createHash("sha256")
        .update(await readFile(resolve(output, name)))
        .digest("hex")}  ${name}`,
  ),
);
await writeFile(
  resolve(output, "SHA256SUMS.txt"),
  `${sums.join("\n")}\n`,
  "utf8",
);
console.log(`Created ${files.length} release assets in dist-release.`);
