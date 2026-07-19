import { z } from "zod";

export const decisionSchema = z.enum(["allow", "deny"]);
export type Decision = z.infer<typeof decisionSchema>;

export const selectorSchema = z.object({
  kind: z.string().min(1).optional(),
  namespace: z.string().min(1).optional(),
  name: z.string().min(1).optional(),
  labels: z.record(z.string(), z.string()).default({}),
});
export type Selector = z.infer<typeof selectorSchema>;

export const ruleSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  source: z.enum(["rego", "conftest", "manifest"]),
  decision: decisionSchema,
  selector: selectorSchema.default({ labels: {} }),
  enabled: z.boolean().default(true),
  priority: z.number().int().default(0),
  description: z.string().default(""),
});
export type Rule = z.infer<typeof ruleSchema>;

export const exceptionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  selector: selectorSchema.default({ labels: {} }),
  suppresses: z.array(z.string().min(1)).min(1),
  reason: z.string().min(1),
  enabled: z.boolean().default(true),
});
export type PolicyException = z.infer<typeof exceptionSchema>;

export const resourceSchema = z.object({
  id: z.string().min(1),
  kind: z.string().min(1),
  namespace: z.string().default("default"),
  name: z.string().min(1),
  labels: z.record(z.string(), z.string()).default({}),
  data: z.record(z.string(), z.unknown()).default({}),
});
export type Resource = z.infer<typeof resourceSchema>;

export const policyBundleSchema = z.object({
  rules: z.array(ruleSchema),
  exceptions: z.array(exceptionSchema).default([]),
  resources: z.array(resourceSchema),
});
export type PolicyBundle = z.infer<typeof policyBundleSchema>;

export type MatchedRule = Rule & { suppressedBy: string[] };
export type ResourceAnalysis = {
  resource: Resource;
  matched: MatchedRule[];
  decisions: Decision[];
  conflicts: MatchedRule[];
  uncovered: boolean;
  exceptionChain: PolicyException[];
};
export type Analysis = {
  resources: ResourceAnalysis[];
  conflictCount: number;
  uncoveredCount: number;
  ruleCoverage: Record<string, number>;
};
