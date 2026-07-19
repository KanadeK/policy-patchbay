import { describe, expect, it } from "vitest";
import {
  analyzeBundle,
  selectorMatches,
  simulateRuleDisabled,
} from "../../src/core/analyze";
import type { PolicyBundle, Resource } from "../../src/core/model";
import sample from "../../examples/kubernetes-conflicts.json";

const bundle = sample as unknown as PolicyBundle;

describe("policy analysis", () => {
  it("matches exact selectors and label subsets", () => {
    const resource: Resource = {
      id: "r",
      kind: "Pod",
      namespace: "prod",
      name: "api",
      labels: { app: "api", tier: "web" },
      data: {},
    };
    expect(
      selectorMatches(
        { kind: "Pod", namespace: "prod", labels: { app: "api" } },
        resource,
      ),
    ).toBe(true);
    expect(selectorMatches({ kind: "Deployment", labels: {} }, resource)).toBe(
      false,
    );
    expect(selectorMatches({ labels: { missing: "yes" } }, resource)).toBe(
      false,
    );
  });

  it("detects all three intentionally conflicting resources", () => {
    const analysis = analyzeBundle(bundle);
    expect(analysis.conflictCount).toBe(3);
    expect(
      analysis.resources
        .filter((entry) => entry.conflicts.length > 0)
        .map((entry) => entry.resource.id),
    ).toEqual(["builder", "canary", "gateway"]);
    expect(analysis.ruleCoverage["deny-privileged"]).toBe(2);
  });

  it("applies exception chains before deciding conflict or coverage", () => {
    const analysis = analyzeBundle(bundle);
    const breakglass = analysis.resources.find(
      (entry) => entry.resource.id === "breakglass",
    )!;
    const approved = analysis.resources.find(
      (entry) => entry.resource.id === "approved",
    )!;
    expect(breakglass.matched[0].suppressedBy).toEqual([
      "breakglass-privileged",
    ]);
    expect(breakglass.uncovered).toBe(true);
    expect(approved.matched[0].suppressedBy).toEqual(["approved-latest"]);
    expect(approved.conflicts).toEqual([]);
  });

  it("recomputes impacted resources when a rule is disabled", () => {
    const simulation = simulateRuleDisabled(bundle, "allow-builder-privileged");
    expect(simulation.before.conflictCount).toBe(3);
    expect(simulation.after.conflictCount).toBe(2);
    expect(simulation.changedResources).toEqual(["builder"]);
  });

  it("leaves an unknown rule simulation unchanged", () => {
    const simulation = simulateRuleDisabled(bundle, "missing-rule");
    expect(simulation.changedResources).toEqual([]);
    expect(simulation.after.conflictCount).toBe(
      simulation.before.conflictCount,
    );
  });
});
