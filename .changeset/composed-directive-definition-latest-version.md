---
"@theguild/federation-composition": patch
---

Report `DIRECTIVE_COMPOSITION_ERROR` when a directive composed with `@composeDirective` is not defined in any of the subgraphs that compose directives of the latest version of its core feature. Previously composition succeeded.

Subgraphs on the latest version of a feature do not each need to define every composed directive: one definition among them is enough. For example, one subgraph can link a feature, compose `@foo` and `@bar`, and define both, while another subgraph links the same feature version, composes only `@foo`, and defines only `@foo`.
