---
"@theguild/federation-composition": patch
---

Allow moving between root types of the same kind (`Query`, `Mutation`, `Subscription`) across subgraphs without a `@key`.

Previously, referencing a root type from another type (e.g. the viewer pattern `type Payload { query: Query }`) failed with a `SATISFIABILITY_ERROR` saying that type `Query` has no `@key`, whenever the selected `Query` field was defined in a different subgraph.

Fixes [#303](https://github.com/graphql-hive/federation-composition/issues/303)
