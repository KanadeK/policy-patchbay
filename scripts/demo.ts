import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { analyzeBundle } from "../src/core/analyze";
import { markdownReport } from "../src/core/report";
import { policyBundleSchema } from "../src/core/model";

const project = resolve(import.meta.dirname, "..");
const fixture = await readFile(
  resolve(project, "examples/kubernetes-conflicts.json"),
  "utf8",
);
const bundle = policyBundleSchema.parse(JSON.parse(fixture));
const analysis = analyzeBundle(bundle);
await mkdir(resolve(project, "dist-release"), { recursive: true });
await writeFile(
  resolve(project, "dist-release/demo-conflict-report.md"),
  markdownReport(analysis),
  "utf8",
);
console.log(
  `Analyzed ${bundle.resources.length} resources: ${analysis.conflictCount} conflicts, ${analysis.uncoveredCount} uncovered. Report: dist-release/demo-conflict-report.md`,
);
