---
"@theguild/federation-composition": patch
---

Changed error messages:

- `INVALID_LINK_DIRECTIVE_USAGE` for a feature linked twice now reads `Cannot link feature "<url>" since it has already been linked in the schema.` instead of `Duplicate inclusion of feature <url>`.
- `INTERFACE_OBJECT_USAGE_ERROR` for a type declared with `@interfaceObject` in every subgraph that defines it now fixes the "is is" typo and lists those subgraphs: `... in which it is defined (it is defined in subgraphs "a" and "b" but should be defined as an interface in at least one subgraph)`.
