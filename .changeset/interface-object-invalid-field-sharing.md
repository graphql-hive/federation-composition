---
"@theguild/federation-composition": patch
---

Report `INVALID_FIELD_SHARING` when a non-shareable field of an interface implementation is also resolved by an `@interfaceObject` type in another subgraph, either as one of its `@key` fields or through `@provides`. Previously these subgraphs composed, unlike with Apollo composition.

Fix a crash (`Expected Item to be an interface type`) when a field with `@provides` that returns an `@interfaceObject` type is defined before that type in the subgraph.
