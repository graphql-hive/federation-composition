---
"@theguild/federation-composition": patch
---

Report `INTERFACE_KEY_MISSING_IMPLEMENTATION_TYPE` for every subgraph that has a resolvable `@key` on an interface but does not define all of the interface's implementation types, as Apollo composition does.

Previously the check was skipped entirely when any subgraph used `@interfaceObject`, and otherwise ran only when some subgraph with the interface `@key` defined no implementation types at all. In that case it also reported subgraphs that were not missing any implementation types, or whose only interface `@key` is `resolvable: false`.
