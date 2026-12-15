---
"@theguild/federation-composition": patch
---

Respect `@shareable` on `@interfaceObject` types and their fields. Previously it was ignored, so a field defined by several `@interfaceObject` subgraphs failed with `INVALID_FIELD_SHARING`, even when marked `@shareable` in all of them.
