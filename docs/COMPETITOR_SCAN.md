# Public repository sample scan

Checked 2026-07-19 using `gh search repos`. Exact searches for `"Policy Patchbay"` and `policy-patchbay` returned no results. The following adjacent public repositories were sampled:

| Repository                                          | Stars | Updated    | Primary function                     | Overlap                                                 |
| --------------------------------------------------- | ----: | ---------- | ------------------------------------ | ------------------------------------------------------- |
| kyverno/kyverno                                     |  7938 | 2026-07-18 | Kubernetes policy engine             | policy enforcement, not cross-source conflict graph     |
| tmobile/pacbot                                      |  1310 | 2026-07-14 | cloud policy bot                     | policy operations, not local rule relationship analysis |
| Azure/enterprise-azure-policy-as-code               |   543 | 2026-07-16 | Azure policy deployment              | deployment workflows only                               |
| globalbao/azure-policy-as-code                      |   186 | 2026-07-06 | Azure guardrails                     | provider-specific examples                              |
| gettek/terraform-azurerm-policy-as-code             |   173 | 2026-06-16 | Terraform Azure modules              | module provisioning                                     |
| hysnsec/awesome-policy-as-code                      |   210 | 2026-06-27 | curated resource list                | no analyzer                                             |
| advanced-security/policy-as-code                    |   105 | 2026-07-17 | GitHub security policy work          | policy authoring, not visualization                     |
| tmobile/magtape                                     |   152 | 2026-03-06 | Kubernetes policy-as-code            | enforcement workflow                                    |
| aws-samples/aws-infra-policy-as-code-with-terraform |    52 | 2026-06-02 | OPA/Terraform security controls      | pre-deploy controls                                     |
| scottwinkler/terraform-policymaker                  |    48 | 2026-05-22 | least-privilege Terraform generation | policy generation                                       |

The sample found no active same-name, highly isomorphic project. Policy Patchbay is deliberately narrower: deterministic, offline normalization of Rego-like imports, Conftest decisions, and manifests into one graph that explains rule coverage, conflicts, exceptions, and a simulated rule change. It does not execute admission control or replace an enforcement engine.
