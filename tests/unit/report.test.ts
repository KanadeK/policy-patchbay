import { describe, expect, it } from "vitest";
import { analyzeBundle } from "../../src/core/analyze";
import { jsonReport, markdownReport, redact } from "../../src/core/report";
import type { PolicyBundle } from "../../src/core/model";
import sample from "../../examples/kubernetes-conflicts.json";

describe("reports", () => {
  const bundle = sample as unknown as PolicyBundle;
  const analysis = analyzeBundle(bundle);

  it("redacts nested sensitive values without hiding ordinary values", () => {
    expect(
      redact({
        token: "abc",
        nested: { password: "xyz", count: 2 },
        values: [{ privateKey: "key" }],
      }),
    ).toEqual({
      token: "[REDACTED]",
      nested: { password: "[REDACTED]", count: 2 },
      values: [{ privateKey: "[REDACTED]" }],
    });
  });

  it("exports markdown with actual conflict participants", () => {
    const report = markdownReport(analysis);
    expect(report).toContain("Conflicting resources: 3");
    expect(report).toContain("deny-privileged, allow-builder-privileged");
  });

  it("exports parseable redacted JSON", () => {
    const report = JSON.parse(
      jsonReport(
        {
          ...bundle,
          resources: [{ ...bundle.resources[0], data: { apiToken: "unsafe" } }],
        },
        analysis,
      ),
    );
    expect(report.generatedBy).toBe("policy-patchbay");
    expect(report.bundle.resources[0].data.apiToken).toBe("[REDACTED]");
  });
});
