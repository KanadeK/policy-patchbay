import type { Analysis, PolicyBundle } from "./model";

const secretKey = /secret|token|password|private.?key/i;
export function redact(value: unknown, key = ""): unknown {
  if (secretKey.test(key)) return "[REDACTED]";
  if (Array.isArray(value)) return value.map((item) => redact(item));
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(
        ([childKey, childValue]) => [childKey, redact(childValue, childKey)],
      ),
    );
  return value;
}

export function jsonReport(bundle: PolicyBundle, analysis: Analysis): string {
  return JSON.stringify(
    redact({ generatedBy: "policy-patchbay", bundle, analysis }),
    null,
    2,
  );
}

export function markdownReport(analysis: Analysis): string {
  const lines = [
    "# Policy Patchbay conflict report",
    "",
    `- Conflicting resources: ${analysis.conflictCount}`,
    `- Uncovered resources: ${analysis.uncoveredCount}`,
    "",
    "## Resources",
  ];
  for (const result of analysis.resources) {
    const label = `${result.resource.kind}/${result.resource.namespace}/${result.resource.name}`;
    lines.push(
      "",
      `### ${label}`,
      `- Decisions: ${result.decisions.join(", ") || "none"}`,
      `- Matched rules: ${result.matched.map((rule) => rule.id).join(", ") || "none"}`,
      `- Conflict rules: ${result.conflicts.map((rule) => rule.id).join(", ") || "none"}`,
      `- Exceptions: ${result.exceptionChain.map((exception) => exception.id).join(", ") || "none"}`,
    );
  }
  return lines.join("\n");
}
