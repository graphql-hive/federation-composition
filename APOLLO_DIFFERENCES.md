# Known differences from Apollo composition

Behavior where `@theguild/federation-composition` differs from `@apollo/composition`,
found while aligning with Apollo composition 2.14. Each entry was reproduced against
`@apollo/composition@2.14.5`, used as a black box: the subgraphs below were composed with both
libraries and the results compared. Apollo's source code was not used.

Keep this list current. When you fix an entry, move it to [Aligned](#aligned) with a link to its
changeset or PR. When you find a new difference, add it with a reproduction.

## Open

### `@tag` cannot be applied to the schema

Since composition 2.3.0, Apollo allows `@tag` on the schema when the subgraph links federation
spec v2.3 or later; that is tag spec v0.3. Federation v2.0 to v2.2 reject it in both libraries.

```graphql
extend schema
  @link(
    url: "https://specs.apollo.dev/federation/v2.3"
    import: ["@key", "@tag"]
  )
  @tag(name: "x")

type Query {
  a: String
}
```

- Apollo: composes.
- Us: `[INVALID_GRAPHQL] Directive "@tag" may not be used on SCHEMA.`

### Tag spec v0.3 is rejected in a subgraph `@link`

`availableFeatures` in `src/subgraph/validation/validate-subgraph.ts` only lists tag `v0.1` and
`v0.2`. Apollo accepts v0.1 to v0.3, and v0.3 is the version our own supergraph output links
(`src/compose.ts`).

```graphql
extend schema
  @link(url: "https://specs.apollo.dev/federation/v2.3", import: ["@key"])
  @link(url: "https://specs.apollo.dev/tag/v0.3", import: ["@tag"])

type Query {
  a: String @tag(name: "x")
}
```

- Apollo: composes.
- Us: `[UNKNOWN_LINK_VERSION] Schema uses unknown version v0.3 of the tag spec`

Apollo locations per tag spec version (observed):

| Location                                                      | v0.1 | v0.2 | v0.3 |
| ------------------------------------------------------------- | ---- | ---- | ---- |
| field, object, interface, union                               | yes  | yes  | yes  |
| argument, scalar, enum, enum value, input object, input field | no   | yes  | yes  |
| schema                                                        | no   | no   | yes  |

There is no tag v0.4: Apollo accepts the `@link` like any unknown feature but does not define
`@tag` for it. Standalone `tag/v0.3` links are supported since Apollo composition 2.4.2.

### `@tag` and `@inaccessible` from a standalone spec `@link` cannot be used

Apollo lets a subgraph use `@tag` or `@inaccessible` imported from the standalone
`https://specs.apollo.dev/tag` or `https://specs.apollo.dev/inaccessible` spec, as long as the
federation spec does not import the same directive. We only accept them from the federation spec.

```graphql
extend schema
  @link(url: "https://specs.apollo.dev/federation/v2.3", import: ["@key"])
  @link(url: "https://specs.apollo.dev/tag/v0.2", import: ["@tag"])

type Query {
  a: String @tag(name: "x")
}
```

- Apollo: composes. The same applies to `inaccessible/v0.2` with `@inaccessible`.
- Us: `[INVALID_GRAPHQL] Unknown directive "@tag". If you meant the "@tag" federation directive, ...`

Apollo 2.14 recommends importing these directives from the federation spec, and reports
`INVALID_LINK_DIRECTIVE_USAGE` when both are linked (we match that), so this mostly affects
subgraphs that only use the standalone link.

### A renamed `@tag` is printed as `@tag` in the supergraph

```graphql
extend schema
  @link(
    url: "https://specs.apollo.dev/federation/v2.3"
    import: ["@key", { name: "@tag", as: "@label" }]
  )

type Query {
  a: String @label(name: "f")
}
```

- Apollo keeps the subgraph's name: it links
  `@link(url: "https://specs.apollo.dev/tag/v0.3", import: [{name: "@tag", as: "@label"}])`,
  defines `directive @label(...)` and prints `a: String @label(name: "f")`. The same applies to
  `@federation__tag`.
- Us: `@link(url: "https://specs.apollo.dev/tag/v0.3")`, `directive @tag(...)` and
  `a: String @tag(name: "f")`.

### A custom `@link` url without a version is accepted

```graphql
extend schema
  @link(url: "https://specs.apollo.dev/federation/v2.3", import: ["@key"])
  @link(url: "https://a.dev/foo")

type Query {
  a: String
}
```

- Apollo: `[INVALID_LINK_IDENTIFIER] Expected a version string (of the form v1.2), got foo`
- Us: composes. We only require a version for `https://specs.apollo.dev/...` urls.

### A `@link` whose name is not a valid GraphQL name is accepted

New in Apollo 2.14 (2.13.2 composes this). The feature name is taken from the url's last
path segment before the version, so `.../pull/825/v0.1` is named `825`.

```graphql
extend schema
  @link(url: "https://specs.apollo.dev/federation/v2.5", import: ["@key"])
  @link(url: "https://github.com/graphql/graphql-spec/pull/825/v0.1", import: ["@oneOf"])

directive @oneOf on INPUT_OBJECT

type Query {
  a(i: I): String
}

input I @oneOf {
  x: String
  y: Int
}
```

- Apollo 2.14: `[INVALID_LINK_DIRECTIVE_USAGE] Cannot link feature "https://github.com/graphql/graphql-spec/pull/825" as "825" since it is not a valid GraphQL name. Please rename to a compliant name via "as".`
- Us: composes and keeps the link in the supergraph.
- Adding `as: "oneOfSpec"` makes Apollo 2.14 accept it.
- Seen in production: a 6-subgraph project links exactly this url (without defining `@oneOf`
  in that subgraph, which Apollo 2.13 already rejected with `Unknown directive "@oneOf"`). Adding
  the check would break that project.

### Order of errors from different subgraphs

We sort subgraphs by id before validating (see `src/validate.ts`). Apollo reports subgraph
`@link` errors in input order, so with subgraphs `b` then `a` it reports `[b] ...` before
`[a] ...` and we report `[a] ...` first. The errors themselves are the same, so tests that span
several subgraphs should use `toContainEqual` rather than relying on order.

Some Apollo messages that list subgraphs use a fixed order instead, and we match those. For
example the "does not have a directive definition" error for `@composeDirective` lists them in
reverse alphabetical order, and the `@interfaceObject` errors list them alphabetically.

### Renaming the link spec with `as:`

```graphql
extend schema
  @link(url: "https://specs.apollo.dev/link/v1.0", as: "l")
  @l(url: "https://specs.apollo.dev/federation/v2.3", import: ["@key"])

type Query {
  a: String
}
```

Both fail, but with different errors:

- Apollo: `[INVALID_GRAPHQL] Unknown directive "@link".`
- Us: `[INVALID_GRAPHQL] Unknown directive "@link".` and `[INVALID_GRAPHQL] Unknown directive "@l".`

### Order of directives on supergraph fields

Cosmetic only. For a field with a composed directive, we print `a: String @bar @join__field(graph: A)`
while Apollo prints `a: String @join__field(graph: A) @bar`.

## Apollo bugs we do not copy

- With federation importing `{ name: "@tag", as: "@mytag" }` and a standalone tag spec linked,
  Apollo 2.13 and 2.14 throw `Unknown directive "@tag". Did you mean "@mytag"?` instead of
  returning a composition error.

## Aligned

Differences found during the 2.14 alignment and fixed:

- `@interfaceObject` alongside Federation 1 subgraphs: `INTERFACE_OBJECT_USAGE_ERROR` only when a
  Federation 1 subgraph has `@key` on the interface with the same name
  (`.changeset/interface-object-federation-1-interface-key.md`).
- Error messages for a feature linked twice and for `@interfaceObject` used in every subgraph
  (`.changeset/align-error-messages-apollo-2-14.md`).
- `@composeDirective`: a composed directive only needs one definition among the subgraphs on the
  latest version of its spec (`.changeset/composed-directive-definition-latest-version.md`).
- `@link` name conflicts between features and imports (`.changeset/link-name-conflicts.md`).
- Directives imported from a custom spec but not composed were checked across subgraphs, and their
  `@link` was added to the supergraph (`.changeset/link-uncomposed-directives.md`).
