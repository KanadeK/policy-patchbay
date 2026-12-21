# Policy Patchbay

[![CI](https://github.com/KanadeK/policy-patchbay/actions/workflows/ci.yml/badge.svg)](https://github.com/KanadeK/policy-patchbay/actions/workflows/ci.yml) [![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](LICENSE) [![Release](https://img.shields.io/github/v/release/KanadeK/policy-patchbay)](https://github.com/KanadeK/policy-patchbay/releases)

**Policy Patchbay turns OPA/Rego, Conftest results, and normalized policy manifests into an explainable, offline map of coverage, contradictory decisions, exception chains, and change impact.** Current status: **v0.1.0**.

![Policy Patchbay running with the committed Kubernetes conflict fixture](docs/assets/patchbay-demo.png)

- Find the participating rules behind a conflicting resource instead of just a failed decision.
- Simulate disabling a rule and immediately recompute the graph and report.
- Export sanitized Markdown or JSON reports without sending imported policies anywhere.

## Quick start

```bash
npm ci
npm run dev
```

Open the local URL shown by Vite. The committed Kubernetes fixture loads automatically and exposes three intentional conflict groups plus two exceptions.

```bash
npm run demo
npm run package
```

`npm run demo` creates `dist-release/demo-conflict-report.md` from the same core analyzer used by the UI.

## Real input to output

Import a normalized JSON/YAML manifest such as [`examples/kubernetes-conflicts.json`](examples/kubernetes-conflicts.json). It contains a privileged Pod, a latest-tag Deployment, and an internal-ingress Service. Each receives both an allow and deny decision; the interface displays the matching rule IDs. The `breakglass-privileged` and `approved-latest` exceptions suppress only their named deny rules. Invalid input produces an explicit parser error; it never becomes an allow.

## Features

- Rego rule-head import, Conftest failure import, and validated YAML/JSON policy-manifest import.
- Shared rule, resource, decision, and exception domain model.
- React Flow relation graph, per-rule coverage, conflict cards, exception chains, and uncovered resources.
- Rule disable simulation with changed-resource output.
- Markdown/JSON report download with secret-like keys redacted.

## Non-goals

This is not an OPA runtime, admission controller, Terraform runner, or cloud scanner. It is an offline analysis and explanation workbench that complements enforcement engines.

## Architecture

The pure domain core is independent of React and networking. See [architecture](docs/ARCHITECTURE.md). Browser imports are local-only; [privacy and security boundaries](docs/PRIVACY_AND_SECURITY.md) explain the report redaction behavior.

## Interface and API

Paste a normalized manifest into the import panel and choose **Import and analyze**. Toggle any rule from the finding section or select a rule under **Simulate disabled rule**. Use either export button for a report. Programmatic consumers can call `analyzeBundle`, `simulateRuleDisabled`, `markdownReport`, and `jsonReport` from `src/core`.

## Testing and packaging

```bash
npm run lint
npm run typecheck
npm run test:coverage
npm run test:e2e
npm run build
npm run package
npm run release-check
```

`make verify`, `make demo`, `make package`, and `make release-check` provide the same entry points where `make` is available. On Windows use the matching `npm run` commands. The suite includes core rules, parsing, state transitions, invalid inputs, redaction, fixture integration, and three browser paths. Core/adapters line coverage is enforced at 80% (current result: 100%).

## Sample data

All examples are committed under `examples/`, are MIT-licensed with the project, require no network, and are intentionally synthetic. They include exactly three conflict groups and two targeted exceptions.

## Privacy and security

No telemetry, server, account, or remote adapter is included. Imported content remains in the browser. Export is a user-triggered download and redacts keys that resemble secrets, tokens, passwords, or private keys. Review exports before sharing.

## Differentiation

A public-repository sample scan found no active same-name and highly isomorphic project. Adjacent projects primarily enforce, deploy, or generate policies; Policy Patchbay focuses on deterministic, cross-source relationship explanation and change simulation. Details: [competitor scan](docs/COMPETITOR_SCAN.md).

## Roadmap

Next: richer Rego AST extraction, Terraform plan normalization, saved local sessions, and graph filtering for large bundles.

## FAQ

**Does it run policies?** No; it analyzes imported decisions and selectors. **Are parser errors permissive?** No; imports return an error and do not create a pass. **Can I use production policies?** Yes locally, but avoid sharing unreviewed exports.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md), and the [code of conduct](CODE_OF_CONDUCT.md). Please include a regression test for behavior changes.
