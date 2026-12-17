---
"@theguild/federation-composition": patch
---

Only directives merged with `@composeDirective` are checked for matching names and features across subgraphs, and only their features are linked in the supergraph, as Apollo composition does. Previously a directive imported from a custom feature but not composed could fail composition with `DIRECTIVE_COMPOSITION_ERROR` ("Composed directive ... is not linked by the same core feature in every subgraph" or "... has incompatible name across subgraphs"), and its `@link` was added to the supergraph.
