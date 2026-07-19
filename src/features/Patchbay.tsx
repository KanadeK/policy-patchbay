import { useMemo, useState } from "react";
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  type Edge,
  type Node,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { analyzeBundle, simulateRuleDisabled } from "../core/analyze";
import { importManifest } from "../adapters/importers";
import { jsonReport, markdownReport } from "../core/report";
import type { PolicyBundle } from "../core/model";
import sample from "../../examples/kubernetes-conflicts.json";

function download(name: string, content: string): void {
  const anchor = document.createElement("a");
  anchor.href = URL.createObjectURL(
    new Blob([content], { type: "text/plain" }),
  );
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(anchor.href);
}

function Graph({ bundle }: { bundle: PolicyBundle }) {
  const analysis = useMemo(() => analyzeBundle(bundle), [bundle]);
  const nodes: Node[] = [
    ...bundle.rules.map((rule, index) => ({
      id: `rule-${rule.id}`,
      position: { x: 0, y: index * 86 },
      data: {
        label: `${rule.decision.toUpperCase()} · ${rule.id}${rule.enabled ? "" : " (disabled)"}`,
      },
      style: {
        borderColor: rule.decision === "deny" ? "#e85d75" : "#58d68d",
        opacity: rule.enabled ? 1 : 0.4,
      },
    })),
    ...analysis.resources.map((entry, index) => ({
      id: `resource-${entry.resource.id}`,
      position: { x: 400, y: index * 120 },
      data: {
        label: `${entry.resource.kind}/${entry.resource.name}${entry.conflicts.length ? " · CONFLICT" : ""}`,
      },
      style: { borderColor: entry.conflicts.length ? "#f7b955" : "#75a7ff" },
    })),
  ];
  const edges: Edge[] = analysis.resources.flatMap((entry) =>
    entry.matched.map((rule) => ({
      id: `${rule.id}-${entry.resource.id}`,
      source: `rule-${rule.id}`,
      target: `resource-${entry.resource.id}`,
      animated: entry.conflicts.some((conflict) => conflict.id === rule.id),
      label: rule.suppressedBy.length
        ? `suppressed: ${rule.suppressedBy.join(",")}`
        : undefined,
      style: { stroke: rule.suppressedBy.length ? "#8e9aac" : undefined },
    })),
  );
  return (
    <div className="graph" aria-label="Policy relationship graph">
      <ReactFlow nodes={nodes} edges={edges} fitView>
        <MiniMap />
        <Controls />
        <Background gap={20} />
      </ReactFlow>
    </div>
  );
}

export function Patchbay() {
  const [bundle, setBundle] = useState<PolicyBundle>(
    sample as unknown as PolicyBundle,
  );
  const [input, setInput] = useState(JSON.stringify(sample, null, 2));
  const [message, setMessage] = useState(
    "Loaded deterministic Kubernetes conflict sample.",
  );
  const [simulatedRule, setSimulatedRule] = useState("");
  const analysis = useMemo(() => analyzeBundle(bundle), [bundle]);
  const simulation = simulatedRule
    ? simulateRuleDisabled(bundle, simulatedRule)
    : undefined;
  function importText(): void {
    const result = importManifest(input);
    if (!result.bundle) {
      setMessage(`Import failed: ${result.errors.join(" ")}`);
      return;
    }
    setBundle(result.bundle);
    setMessage(
      `Imported ${result.bundle.rules.length} rules and ${result.bundle.resources.length} resources.`,
    );
    setSimulatedRule("");
  }
  function toggle(ruleId: string): void {
    setBundle((current) => ({
      ...current,
      rules: current.rules.map((rule) =>
        rule.id === ruleId ? { ...rule, enabled: !rule.enabled } : rule,
      ),
    }));
    setMessage(`Recomputed graph after toggling ${ruleId}.`);
  }
  return (
    <main>
      <header>
        <div>
          <p className="eyebrow">offline policy-as-code observability</p>
          <h1>Policy Patchbay</h1>
          <p className="subtitle">
            Trace coverage, contradictions, exception chains, and the impact of
            a policy change.
          </p>
        </div>
        <div className="status" role="status">
          {message}
        </div>
      </header>
      <section className="metrics" aria-label="analysis summary">
        <article>
          <strong>{analysis.conflictCount}</strong>
          <span>conflicting resources</span>
        </article>
        <article>
          <strong>{analysis.uncoveredCount}</strong>
          <span>uncovered resources</span>
        </article>
        <article>
          <strong>{bundle.rules.filter((rule) => rule.enabled).length}</strong>
          <span>active rules</span>
        </article>
      </section>
      <section className="workspace">
        <div className="panel import">
          <h2>Import normalized policy manifest</h2>
          <p>JSON or YAML. Invalid input never becomes an allow decision.</p>
          <textarea
            aria-label="Policy manifest input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
          />
          <button onClick={importText}>Import and analyze</button>
          <div className="exports">
            <button
              onClick={() =>
                download("policy-patchbay-report.md", markdownReport(analysis))
              }
            >
              Export Markdown
            </button>
            <button
              onClick={() =>
                download(
                  "policy-patchbay-report.json",
                  jsonReport(bundle, analysis),
                )
              }
            >
              Export JSON
            </button>
          </div>
        </div>
        <div className="panel visualization">
          <h2>Rule-to-resource patchbay</h2>
          <Graph bundle={bundle} />
        </div>
      </section>
      <section className="panel findings">
        <h2>Findings and impact simulation</h2>
        <div className="simulation">
          <label htmlFor="rule-select">Simulate disabled rule</label>
          <select
            id="rule-select"
            value={simulatedRule}
            onChange={(event) => setSimulatedRule(event.target.value)}
          >
            <option value="">Choose a rule</option>
            {bundle.rules.map((rule) => (
              <option key={rule.id} value={rule.id}>
                {rule.id}
              </option>
            ))}
          </select>
          {simulation && (
            <output>
              {simulation.changedResources.length} resource(s) would change:{" "}
              {simulation.changedResources.join(", ") || "none"}
            </output>
          )}
        </div>
        <div className="finding-grid">
          {analysis.resources.map((entry) => (
            <article
              key={entry.resource.id}
              className={
                entry.conflicts.length ? "finding conflict" : "finding"
              }
            >
              <h3>
                {entry.resource.kind}/{entry.resource.name}
              </h3>
              <p>
                Decisions: <b>{entry.decisions.join(" + ") || "none"}</b>
              </p>
              <p>
                Rules:{" "}
                {entry.matched.map((rule) => rule.id).join(", ") || "none"}
              </p>
              <p>
                Exceptions:{" "}
                {entry.exceptionChain
                  .map((exception) => exception.name)
                  .join(", ") || "none"}
              </p>
              {entry.conflicts.length > 0 && (
                <p className="warning">
                  Conflict:{" "}
                  {entry.conflicts.map((rule) => rule.id).join(" ↔ ")}
                </p>
              )}
            </article>
          ))}
        </div>
        <div className="rule-list">
          {bundle.rules.map((rule) => (
            <button
              key={rule.id}
              className={rule.enabled ? "" : "disabled"}
              onClick={() => toggle(rule.id)}
              aria-pressed={rule.enabled}
            >
              {rule.enabled ? "Disable" : "Enable"} {rule.id}{" "}
              <small>coverage {analysis.ruleCoverage[rule.id]}</small>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
