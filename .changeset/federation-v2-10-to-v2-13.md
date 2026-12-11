---
"@theguild/federation-composition": minor
---

Accept federation v2.10 to v2.13

Subgraphs can link `https://specs.apollo.dev/federation/v2.10`, `v2.11`, `v2.12` and `v2.13`. The supergraph uses join v0.5, as for v2.8 and v2.9.

Features of these versions that this library cannot compose yet fail the composition with an `UNSUPPORTED_FEATURE` error instead of being dropped from the supergraph:

- Apollo Connectors: a v2.10+ subgraph that links `https://specs.apollo.dev/connect`.
- `@cacheTag` (v2.12+).

Versions above v2.13 are still rejected (`UNKNOWN_FEDERATION_LINK_VERSION`). Federation versions are now compared by major and minor number, so v2.10 ranks above v2.9.
