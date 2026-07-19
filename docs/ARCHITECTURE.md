# Architecture

`src/core` contains pure models, normalization contracts, matching, conflict analysis, impact comparison, and safe report serialization. `src/adapters` turns Rego text, Conftest JSON, and YAML/JSON manifests into those contracts. `src/features` is a React UI; it has no policy semantics beyond calling the core. Sample fixtures live in `examples/` and run with no network.

An exception matches a resource and suppresses only the rule IDs it names. Decisions are computed after suppression; a conflict is a resource with both allow and deny decisions. A parser failure is returned as an error and never promoted to an allow decision.
