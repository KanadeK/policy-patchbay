import type {
  Analysis,
  MatchedRule,
  PolicyBundle,
  PolicyException,
  Resource,
  Rule,
  Selector,
} from "./model";

export function selectorMatches(
  selector: Selector,
  resource: Resource,
): boolean {
  if (selector.kind && selector.kind !== resource.kind) return false;
  if (selector.namespace && selector.namespace !== resource.namespace)
    return false;
  if (selector.name && selector.name !== resource.name) return false;
  return Object.entries(selector.labels).every(
    ([key, value]) => resource.labels[key] === value,
  );
}

function activeExceptions(
  exceptions: PolicyException[],
  resource: Resource,
): PolicyException[] {
  return exceptions.filter(
    (exception) =>
      exception.enabled && selectorMatches(exception.selector, resource),
  );
}

function matchesFor(
  resource: Resource,
  rules: Rule[],
  exceptions: PolicyException[],
): { matched: MatchedRule[]; exceptionChain: PolicyException[] } {
  const exceptionChain = activeExceptions(exceptions, resource);
  const matched = rules
    .filter((rule) => rule.enabled && selectorMatches(rule.selector, resource))
    .map((rule) => ({
      ...rule,
      suppressedBy: exceptionChain
        .filter((exception) => exception.suppresses.includes(rule.id))
        .map((exception) => exception.id),
    }));
  return { matched, exceptionChain };
}

export function analyzeBundle(bundle: PolicyBundle): Analysis {
  const ruleCoverage = Object.fromEntries(
    bundle.rules.map((rule) => [rule.id, 0]),
  );
  const resources = bundle.resources.map((resource) => {
    const { matched, exceptionChain } = matchesFor(
      resource,
      bundle.rules,
      bundle.exceptions,
    );
    for (const match of matched) ruleCoverage[match.id] += 1;
    const effective = matched.filter(
      (match) => match.suppressedBy.length === 0,
    );
    const decisions = [...new Set(effective.map((match) => match.decision))];
    const conflicts = decisions.length > 1 ? effective : [];
    return {
      resource,
      matched,
      decisions,
      conflicts,
      uncovered: effective.length === 0,
      exceptionChain,
    };
  });
  return {
    resources,
    conflictCount: resources.filter((result) => result.conflicts.length > 0)
      .length,
    uncoveredCount: resources.filter((result) => result.uncovered).length,
    ruleCoverage,
  };
}

export function simulateRuleDisabled(
  bundle: PolicyBundle,
  ruleId: string,
): { before: Analysis; after: Analysis; changedResources: string[] } {
  const before = analyzeBundle(bundle);
  const after = analyzeBundle({
    ...bundle,
    rules: bundle.rules.map((rule) =>
      rule.id === ruleId ? { ...rule, enabled: false } : rule,
    ),
  });
  const changedResources = before.resources
    .filter((entry, index) => {
      const next = after.resources[index];
      return (
        entry.decisions.join(",") !== next.decisions.join(",") ||
        entry.conflicts.map((rule) => rule.id).join(",") !==
          next.conflicts.map((rule) => rule.id).join(",")
      );
    })
    .map((entry) => entry.resource.id);
  return { before, after, changedResources };
}
