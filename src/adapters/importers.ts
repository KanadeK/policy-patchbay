import yaml from "js-yaml";
import {
  policyBundleSchema,
  type PolicyBundle,
  type Resource,
  type Rule,
} from "../core/model";

export type ImportResult = { bundle?: PolicyBundle; errors: string[] };

function parseObject(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return yaml.load(text);
  }
}

export function importManifest(text: string): ImportResult {
  try {
    return { bundle: policyBundleSchema.parse(parseObject(text)), errors: [] };
  } catch (error) {
    return {
      errors: [
        error instanceof Error ? error.message : "Manifest parsing failed",
      ],
    };
  }
}

export function importConftest(text: string): ImportResult {
  try {
    const raw = parseObject(text) as Array<{
      filename: string;
      namespace?: string;
      failures?: Array<{
        msg: string;
        metadata?: { id?: string; decision?: "allow" | "deny" };
      }>;
    }>;
    if (!Array.isArray(raw)) throw new Error("Conftest input must be an array");
    const rules: Rule[] = raw.flatMap((file, fileIndex) =>
      (file.failures ?? []).map((failure, failureIndex) => ({
        id: failure.metadata?.id ?? `conftest-${fileIndex}-${failureIndex}`,
        name: failure.msg,
        source: "conftest" as const,
        decision: failure.metadata?.decision ?? "deny",
        selector: { namespace: file.namespace, labels: {} },
        enabled: true,
        priority: 0,
        description: `From ${file.filename}`,
      })),
    );
    return {
      bundle: policyBundleSchema.parse({
        rules,
        exceptions: [],
        resources: [],
      }),
      errors: [],
    };
  } catch (error) {
    return {
      errors: [
        error instanceof Error ? error.message : "Conftest parsing failed",
      ],
    };
  }
}

export function importRego(text: string): ImportResult {
  const packageMatch = text.match(/^\s*package\s+([\w.]+)/m);
  const denyMatches = [
    ...text.matchAll(/^\s*(deny|allow)\[?[^\n]*\]?\s*(?::=|=)/gm),
  ];
  if (!packageMatch || denyMatches.length === 0)
    return {
      errors: [
        "Rego parsing failed: expected a package and at least one allow/deny rule assignment",
      ],
    };
  const rules: Rule[] = denyMatches.map((match, index) => ({
    id: `rego-${packageMatch[1]}-${index}`,
    name: `${packageMatch[1]}.${match[1]}`,
    source: "rego",
    decision: match[1] as "allow" | "deny",
    selector: { labels: {} },
    enabled: true,
    priority: 0,
    description:
      "Imported from Rego rule head; refine the selector in a manifest for resource-level matching.",
  }));
  return {
    bundle: policyBundleSchema.parse({ rules, exceptions: [], resources: [] }),
    errors: [],
  };
}

export function mergeImports(
  results: ImportResult[],
  resources: Resource[] = [],
): ImportResult {
  const errors = results.flatMap((result) => result.errors);
  if (errors.length > 0) return { errors };
  return {
    bundle: policyBundleSchema.parse({
      rules: results.flatMap((result) => result.bundle?.rules ?? []),
      exceptions: results.flatMap((result) => result.bundle?.exceptions ?? []),
      resources,
    }),
    errors: [],
  };
}
