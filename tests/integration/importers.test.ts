import { describe, expect, it } from "vitest";
import {
  importConftest,
  importManifest,
  importRego,
  mergeImports,
} from "../../src/adapters/importers";

describe("imports", () => {
  it("normalizes a YAML manifest into the shared domain model", () => {
    const result = importManifest(
      "rules:\n  - id: deny-web\n    name: deny web\n    source: manifest\n    decision: deny\n    selector:\n      kind: Pod\nresources:\n  - id: web\n    kind: Pod\n    name: web\n",
    );
    expect(result.errors).toEqual([]);
    expect(result.bundle?.rules[0].selector.labels).toEqual({});
    expect(result.bundle?.resources[0].namespace).toBe("default");
  });

  it("returns a parse failure instead of a permissive policy for invalid manifest input", () => {
    const result = importManifest("{ this is not valid");
    expect(result.bundle).toBeUndefined();
    expect(result.errors[0]).toMatch(/failed|Expected|Invalid/i);
  });

  it("normalizes actual Conftest failure entries", () => {
    const result = importConftest(
      JSON.stringify([
        {
          filename: "deployment.yaml",
          namespace: "prod",
          failures: [
            {
              msg: "latest tags prohibited",
              metadata: { id: "no-latest", decision: "deny" },
            },
          ],
        },
      ]),
    );
    expect(result.errors).toEqual([]);
    expect(result.bundle?.rules).toMatchObject([
      { id: "no-latest", source: "conftest", decision: "deny" },
    ]);
  });

  it("imports Rego rule heads and rejects a malformed Rego module", () => {
    expect(
      importRego(
        'package kubernetes.security\ndeny[msg] { input.kind == "Pod" }',
      ).bundle?.rules[0],
    ).toMatchObject({ source: "rego", decision: "deny" });
    expect(importRego("allow { broken").errors[0]).toContain(
      "Rego parsing failed",
    );
  });

  it("merges only successful imports and keeps errors visible", () => {
    const good = importRego("package test\nallow := true");
    const bad = importRego("package missing");
    expect(
      mergeImports(
        [good],
        [
          {
            id: "r",
            kind: "Pod",
            name: "p",
            namespace: "default",
            labels: {},
            data: {},
          },
        ],
      ).bundle?.resources,
    ).toHaveLength(1);
    expect(mergeImports([good, bad]).errors).toHaveLength(1);
  });
});
