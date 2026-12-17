---
"@theguild/federation-composition": patch
---

Report `INVALID_LINK_DIRECTIVE_USAGE` for name conflicts between linked features and their imports. Previously composition succeeded. Only the first conflict of each subgraph is reported:

- Two features with the same name (or renamed with `as:` to the same name), including the `federation` and `link` specs: `Cannot link feature <url> as "<name>" since another feature "<url>" already uses that alias. Please rename the feature to avoid conflicts via "as".`
- The same name imported from two features: `Cannot import "<name>" from feature "<url>" since it was previously imported from feature "<url>". Please rename the import to avoid conflicts via "as".`
- An import that matches the root directive (`@<name>`) or a namespaced name (`<name>__*`) of another feature: `Cannot import "<name>" from feature "<url>" since it can be confused with a namespaced name from another linked feature "<url>". Please rename the import or feature to avoid conflicts via "as".`
- `@tag` or `@inaccessible` imported from the federation spec while `https://specs.apollo.dev/tag` or `https://specs.apollo.dev/inaccessible` is also linked: `Please import "@tag" from the feature "https://specs.apollo.dev/federation" instead of using "https://specs.apollo.dev/tag" to avoid potential unexpected behavior in the future.`

Rename the feature with `as:` or the import with `import: [{ name: "@x", as: "@y" }]` to resolve a conflict.
