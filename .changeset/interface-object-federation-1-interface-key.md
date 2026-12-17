---
"@theguild/federation-composition": patch
---

Report `INTERFACE_OBJECT_USAGE_ERROR` when a Federation 2 subgraph uses `@interfaceObject` on a type and a Federation 1 subgraph defines `@key` on an interface with the same name. A `@key` on an interface in a Federation 1 subgraph does not guarantee that the subgraph can resolve the `__typename` of the implementation types, which `@interfaceObject` depends on. Previously composition succeeded.

`@interfaceObject` on other types can still be used alongside Federation 1 subgraphs.
