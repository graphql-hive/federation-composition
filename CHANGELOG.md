# @theguild/federation-composition

## 0.30.0

### Minor Changes

- [#370](https://github.com/graphql-hive/federation-composition/pull/370) [`d92860d`](https://github.com/graphql-hive/federation-composition/commit/d92860dadb52b7c01f35bd4148c5e102f597f417) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Support `@link(url: "https://specs.apollo.dev/federation/v2.14")`. Federation v2.14 has the same directives as v2.13. Previously a subgraph linking v2.14 failed with `UNKNOWN_FEDERATION_LINK_VERSION`.

### Patch Changes

- [#370](https://github.com/graphql-hive/federation-composition/pull/370) [`d92860d`](https://github.com/graphql-hive/federation-composition/commit/d92860dadb52b7c01f35bd4148c5e102f597f417) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Changed error messages:
  - `INVALID_LINK_DIRECTIVE_USAGE` for a feature linked twice now reads `Cannot link feature "<url>" since it has already been linked in the schema.` instead of `Duplicate inclusion of feature <url>`.
  - `INTERFACE_OBJECT_USAGE_ERROR` for a type declared with `@interfaceObject` in every subgraph that defines it now fixes the "is is" typo and lists those subgraphs: `... in which it is defined (it is defined in subgraphs "a" and "b" but should be defined as an interface in at least one subgraph)`.

- [#370](https://github.com/graphql-hive/federation-composition/pull/370) [`d92860d`](https://github.com/graphql-hive/federation-composition/commit/d92860dadb52b7c01f35bd4148c5e102f597f417) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Report `DIRECTIVE_COMPOSITION_ERROR` when a directive composed with `@composeDirective` is not defined in any of the subgraphs that compose directives of the latest version of its core feature. Previously composition succeeded.

  Subgraphs on the latest version of a feature do not each need to define every composed directive: one definition among them is enough. For example, one subgraph can link a feature, compose `@foo` and `@bar`, and define both, while another subgraph links the same feature version, composes only `@foo`, and defines only `@foo`.

- [#370](https://github.com/graphql-hive/federation-composition/pull/370) [`d92860d`](https://github.com/graphql-hive/federation-composition/commit/d92860dadb52b7c01f35bd4148c5e102f597f417) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Report `INTERFACE_OBJECT_USAGE_ERROR` when a Federation 2 subgraph uses `@interfaceObject` on a type and a Federation 1 subgraph defines `@key` on an interface with the same name. A `@key` on an interface in a Federation 1 subgraph does not guarantee that the subgraph can resolve the `__typename` of the implementation types, which `@interfaceObject` depends on. Previously composition succeeded.

  `@interfaceObject` on other types can still be used alongside Federation 1 subgraphs.

- [#370](https://github.com/graphql-hive/federation-composition/pull/370) [`d92860d`](https://github.com/graphql-hive/federation-composition/commit/d92860dadb52b7c01f35bd4148c5e102f597f417) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Report `INVALID_LINK_DIRECTIVE_USAGE` for name conflicts between linked features and their imports. Previously composition succeeded. Only the first conflict of each subgraph is reported:
  - Two features with the same name (or renamed with `as:` to the same name), including the `federation` and `link` specs: `Cannot link feature <url> as "<name>" since another feature "<url>" already uses that alias. Please rename the feature to avoid conflicts via "as".`
  - The same name imported from two features: `Cannot import "<name>" from feature "<url>" since it was previously imported from feature "<url>". Please rename the import to avoid conflicts via "as".`
  - An import that matches the root directive (`@<name>`) or a namespaced name (`<name>__*`) of another feature: `Cannot import "<name>" from feature "<url>" since it can be confused with a namespaced name from another linked feature "<url>". Please rename the import or feature to avoid conflicts via "as".`
  - `@tag` or `@inaccessible` imported from the federation spec while `https://specs.apollo.dev/tag` or `https://specs.apollo.dev/inaccessible` is also linked: `Please import "@tag" from the feature "https://specs.apollo.dev/federation" instead of using "https://specs.apollo.dev/tag" to avoid potential unexpected behavior in the future.`

  Rename the feature with `as:` or the import with `import: [{ name: "@x", as: "@y" }]` to resolve a conflict.

- [#370](https://github.com/graphql-hive/federation-composition/pull/370) [`d92860d`](https://github.com/graphql-hive/federation-composition/commit/d92860dadb52b7c01f35bd4148c5e102f597f417) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Only directives merged with `@composeDirective` are checked for matching names and features across subgraphs, and only their features are linked in the supergraph, as Apollo composition does. Previously a directive imported from a custom feature but not composed could fail composition with `DIRECTIVE_COMPOSITION_ERROR` ("Composed directive ... is not linked by the same core feature in every subgraph" or "... has incompatible name across subgraphs"), and its `@link` was added to the supergraph.

## 0.29.3

### Patch Changes

- [#360](https://github.com/graphql-hive/federation-composition/pull/360) [`8d6fec1`](https://github.com/graphql-hive/federation-composition/commit/8d6fec11ee5e93eb8155e7d00dbdfb3d114076f9) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Report `INTERFACE_KEY_MISSING_IMPLEMENTATION_TYPE` for every subgraph that has a resolvable `@key` on an interface but does not define all of the interface's implementation types, as Apollo composition does.

  Previously the check was skipped entirely when any subgraph used `@interfaceObject`, and otherwise ran only when some subgraph with the interface `@key` defined no implementation types at all. In that case it also reported subgraphs that were not missing any implementation types, or whose only interface `@key` is `resolvable: false`.

- [#362](https://github.com/graphql-hive/federation-composition/pull/362) [`b076163`](https://github.com/graphql-hive/federation-composition/commit/b07616391be32dea355fb79c1c73aa78863af4ab) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Report `INTERFACE_FIELD_NO_IMPLEM` when an interface implements another interface but lacks a field that an `@interfaceObject` added to the implemented interface, as Apollo composition does. Previously composition succeeded and produced an invalid supergraph.

## 0.29.2

### Patch Changes

- [#357](https://github.com/graphql-hive/federation-composition/pull/357) [`0b22ce8`](https://github.com/graphql-hive/federation-composition/commit/0b22ce8a8b2acd9934e0959eac446e094a629e85) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Report `INVALID_FIELD_SHARING` when a non-shareable field of an interface implementation is also resolved by an `@interfaceObject` type in another subgraph, either as one of its `@key` fields or through `@provides`. Previously these subgraphs composed, unlike with Apollo composition.

  Fix a crash (`Expected Item to be an interface type`) when a field with `@provides` that returns an `@interfaceObject` type is defined before that type in the subgraph.

- [#358](https://github.com/graphql-hive/federation-composition/pull/358) [`0b57ec1`](https://github.com/graphql-hive/federation-composition/commit/0b57ec14f4f0151f50c452eaecc90b825e997326) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Reject `@override` on fields of `@interfaceObject` types with `OVERRIDE_COLLISION_WITH_ANOTHER_DIRECTIVE`, as Apollo composition does. Previously these subgraphs composed.

- [#361](https://github.com/graphql-hive/federation-composition/pull/361) [`23ed2ca`](https://github.com/graphql-hive/federation-composition/commit/23ed2ca2cec3abed982e7776d0843430a79c07b9) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Respect `@shareable` on `@interfaceObject` types and their fields. Previously it was ignored, so a field defined by several `@interfaceObject` subgraphs failed with `INVALID_FIELD_SHARING`, even when marked `@shareable` in all of them.

## 0.29.1

### Patch Changes

- [#354](https://github.com/graphql-hive/federation-composition/pull/354) [`f801d32`](https://github.com/graphql-hive/federation-composition/commit/f801d32716fa144e75507bc3867003db6d05bb87) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Fix false-positive `SATISFIABILITY_ERROR` when non-entity types implementing an interface need to reach fields of an `@interfaceObject` type in another subgraph. Implementations only need to resolve the `@interfaceObject`'s key fields; they no longer have to be entities themselves.

  For example, the following subgraphs now compose successfully (as they do with Apollo composition):

  ```graphql
  # Subgraph A
  type Query {
    cart: Cart
  }

  type Cart {
    items: [Item]
  }

  interface Item {
    skuId: ID!
  }

  type DigitalItem implements Item {
    skuId: ID! @shareable
    download: Boolean
  }

  type PhysicalItem implements Item {
    skuId: ID! @shareable
    shipping: Boolean
  }
  ```

  ```graphql
  # Subgraph B
  type Item @interfaceObject @key(fields: "skuId") @shareable {
    skuId: ID!
    product: Product
  }

  type Product {
    id: ID!
    name: String
  }
  ```

  Previously, composition failed with `cannot find field "DigitalItem.product"` (and the same for `PhysicalItem.product`), unless `@key(fields: "skuId")` was added to `Item`, `DigitalItem` and `PhysicalItem` in subgraph A.

  `@external` fields of `@interfaceObject` types are no longer treated as resolvable by the `@interfaceObject`'s own subgraph when validating `@requires`.

## 0.29.0

### Minor Changes

- [#352](https://github.com/graphql-hive/federation-composition/pull/352) [`4dabf8e`](https://github.com/graphql-hive/federation-composition/commit/4dabf8ec45ac527661b0dd3ef02324e137b4eafe) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Accept federation v2.10 to v2.13

  Subgraphs can link `https://specs.apollo.dev/federation/v2.10`, `v2.11`, `v2.12` and `v2.13`. The supergraph uses join v0.5, as for v2.8 and v2.9.

  Features of these versions that this library cannot compose yet fail the composition with an `UNSUPPORTED_FEATURE` error instead of being dropped from the supergraph:
  - Apollo Connectors: a v2.10+ subgraph that links `https://specs.apollo.dev/connect`.
  - `@cacheTag` (v2.12+).

  Versions above v2.13 are still rejected (`UNKNOWN_FEDERATION_LINK_VERSION`). Federation versions are now compared by major and minor number, so v2.10 ranks above v2.9.

## 0.28.0

### Minor Changes

- [#347](https://github.com/graphql-hive/federation-composition/pull/347) [`4b1748e`](https://github.com/graphql-hive/federation-composition/commit/4b1748ef0500862d54858ff903b96bbd8bbda367) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Add a `skipSatisfiability` option to `composeSchemaContract`. A contract only adds `@inaccessible` to an already composed graph, so when the same services composed successfully without the contract, the satisfiability check cannot find anything new. Skipping it cuts roughly 45% of the time spent composing each contract.

  ```ts
  const base = composeServices(services);

  if (!base.errors) {
    const contract = composeSchemaContract(services, filter, true, {
      skipSatisfiability: true,
    });
  }
  ```

  The `@inaccessible` rules that contracts can trigger (for example `REFERENCED_INACCESSIBLE`, `REQUIRED_INACCESSIBLE` and `ONLY_INACCESSIBLE_CHILDREN`) keep running.

- [#347](https://github.com/graphql-hive/federation-composition/pull/347) [`4b1748e`](https://github.com/graphql-hive/federation-composition/commit/4b1748ef0500862d54858ff903b96bbd8bbda367) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Add `composeServicesWithContracts` to compose a supergraph together with its schema contracts.

  Instead of composing all the subgraphs again for every contract, each contract is derived from the composed supergraph: the tag filter is applied to it, and only the rules about `@inaccessible` run, since those are the only ones a contract can fail. The results are the same as `composeServices` followed by `composeSchemaContract` for each contract, at a fraction of the time and memory.
  The document of a contract reuses the definitions it has in common with the supergraph's document, so each contract adds little memory, however many there are.

  ```ts
  const { supergraph, contracts } = composeServicesWithContracts(services, [
    { filter: { include: new Set(["public"]), exclude: new Set() } },
    {
      filter: { include: new Set(), exclude: new Set(["internal"]) },
      removeUnreachableTypes: false,
    },
  ]);
  ```

  When the subgraphs fail to compose, each contract is composed from the subgraphs, as before.

## 0.27.3

### Patch Changes

- [#349](https://github.com/graphql-hive/federation-composition/pull/349) [`78c6af6`](https://github.com/graphql-hive/federation-composition/commit/78c6af68ac5ebd6371dea88041eac6c198ca181e) Thanks [@jdolle](https://github.com/jdolle)! - Fail composition when a field is `@deprecated` but the interface field it implements is not.

  The GraphQL specification does not allow this, and graphql-js 17 rejects such a schema. Composition used to succeed and produce a supergraph and public schema that fail schema validation.

  This can happen within one subgraph, and also across subgraphs that are each valid on their own. For example, the `catalog` subgraph defines the interface and the `inventory` subgraph deprecates the field on the shared entity:

  ```graphql
  # catalog
  interface Product {
    sku: String!
    title: String
  }

  type Book implements Product @key(fields: "sku") {
    sku: String!
    title: String
  }
  ```

  ```graphql
  # inventory
  type Book @key(fields: "sku") {
    sku: String! @deprecated(reason: "Use upc")
    upc: String!
    inStock: Boolean!
  }
  ```

  After merging, `Book.sku` is deprecated and `Product.sku` is not. Composition now fails with an `INVALID_GRAPHQL` error:

  ```
  Interface field Product.sku is not deprecated, so implementation field Book.sku must not be deprecated.
  ```

  To fix it, deprecate the interface field as well, or remove the deprecation from the implementing field.

## 0.27.2

### Patch Changes

- [#344](https://github.com/graphql-hive/federation-composition/pull/344) [`a77815f`](https://github.com/graphql-hive/federation-composition/commit/a77815fc994516dcf1db0d9b2c627abfc88f936e) Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fix a crash when a directive shares its name with a type. Directives and types live in separate namespaces in GraphQL, but subgraph state kept both in a single map, so `directive @TaskStatus` next to `enum TaskStatus` threw `Expected TaskStatus to be an enum type` instead of composing.

- [#345](https://github.com/graphql-hive/federation-composition/pull/345) [`8bd2873`](https://github.com/graphql-hive/federation-composition/commit/8bd28736af9a559eb07f2cbe8b0f84a0bb75fcd6) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Keep untagged arguments of included fields in schema contracts.

  Previously, when a contract used an include filter, arguments of an included field were marked `@inaccessible` unless they were tagged themselves. Optional arguments silently disappeared from the contract schema, and required arguments failed composition with `REQUIRED_INACCESSIBLE`.

  An argument without its own `@tag` now inherits the tags of its field, matching the behavior of Apollo contracts. Arguments with their own `@tag` are still filtered by their own tags.

  ```graphql
  type Query {
    user(id: ID!): User @tag(name: "public")
    users(first: Int): [User] @tag(name: "public")
  }
  ```

  With `include: ["public"]`, the contract schema now composes and contains:

  ```graphql
  type Query {
    user(id: ID!): User
    users(first: Int): [User]
  }
  ```

## 0.27.1

### Patch Changes

- [#340](https://github.com/graphql-hive/federation-composition/pull/340) [`5916ae7`](https://github.com/graphql-hive/federation-composition/commit/5916ae78ac0c1c7b666a60403f1e3834a2d58243) Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Preserve `@external`, `@requires`, and `@provides` metadata when composing fields contributed by `@interfaceObject` subgraphs.

## 0.27.0

### Minor Changes

- [#335](https://github.com/graphql-hive/federation-composition/pull/335) [`faabae5`](https://github.com/graphql-hive/federation-composition/commit/faabae542c66a1d570cdee45e3cd5a77fce333a3) Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Add satisfiability checking for `@fromContext` arguments

## 0.26.3

### Patch Changes

- [#336](https://github.com/graphql-hive/federation-composition/pull/336) [`12a4834`](https://github.com/graphql-hive/federation-composition/commit/12a483458b29f6b6abd83bbfb0ada332b2815a8e) Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Report composition errors instead of throwing when `@requires`, `@key`, `@provides`, or `@fromContext` selections cannot be resolved against the merged supergraph.

  Selection-dependent validation now runs only after the other supergraph rules confirm the merged state is valid.

## 0.26.2

### Patch Changes

- [#332](https://github.com/graphql-hive/federation-composition/pull/332) [`3b1028e`](https://github.com/graphql-hive/federation-composition/commit/3b1028e43aee6d1c39d836ece13fcb510f88888a) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Fix scalar `ContextFieldValue` being annotated with `@inaccessible` within the supergraph when composing a contract schema.

## 0.26.1

### Patch Changes

- [#329](https://github.com/graphql-hive/federation-composition/pull/329) [`396442a`](https://github.com/graphql-hive/federation-composition/commit/396442a30dd8262560b38a67fb307aeb690541d5) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Preserve types referenced by directive arguments when removing unreachable types from schema contracts.

- [#328](https://github.com/graphql-hive/federation-composition/pull/328) [`332a10a`](https://github.com/graphql-hive/federation-composition/commit/332a10a67005ed848e6878ca242cb60fd885dd7b) Thanks [@robbin-norberg-vcc](https://github.com/robbin-norberg-vcc)! - Prevent `federation__ContextFieldValue` declared in a subgraph's `_service.sdl` from leaking into the supergraph.

## 0.26.0

### Minor Changes

- [#324](https://github.com/graphql-hive/federation-composition/pull/324) [`340c2ea`](https://github.com/graphql-hive/federation-composition/commit/340c2ea21dc23f4a49387c3e176d3b7c7e9bf150) Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Support for `@context` and `@fromContext`

## 0.25.0

### Minor Changes

- [#322](https://github.com/graphql-hive/federation-composition/pull/322) [`7bf6ee5`](https://github.com/graphql-hive/federation-composition/commit/7bf6ee597c06c723ca744837aad219099d9ccda4) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Support GraphQL.js 17 as a peer dependency alongside GraphQL.js 16.

## 0.24.1

### Patch Changes

- [#319](https://github.com/graphql-hive/federation-composition/pull/319) [`c0d24a3`](https://github.com/graphql-hive/federation-composition/commit/c0d24a3f6e619961c7ab24597d2e9a08f621c704) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Further improve whitespace formatting and reduce overhead for `addInaccessibleToUnreachableTypes` and `composeSchemaContract` by operating on already parsed documents instead of parsing the sdl.

## 0.24.0

### Minor Changes

- [#317](https://github.com/graphql-hive/federation-composition/pull/317) [`62edbf4`](https://github.com/graphql-hive/federation-composition/commit/62edbf43c8b1217293e59511135c840aaf865c02) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Reduce formatting of the supergraph SDL.

## 0.23.3

### Patch Changes

- [#315](https://github.com/graphql-hive/federation-composition/pull/315) [`45425fc`](https://github.com/graphql-hive/federation-composition/commit/45425fccf6bd8a83f94861b315a66479f7c432ba) Thanks [@jdolle](https://github.com/jdolle)! - Composition keeps `@oneOf` in the public graph, if it's defined in the supergraph

  This ensures older versions of codegen and other tools that rely on the public SDL are compatible with the output.

## 0.23.2

### Patch Changes

- [#312](https://github.com/graphql-hive/federation-composition/pull/312) [`32039b3`](https://github.com/graphql-hive/federation-composition/commit/32039b32866c642913b26d63fe23d0c55ac9deb8) Thanks [@jdolle](https://github.com/jdolle)! - Support composing directive argument default values. E.g.

  ```graphql
  extend schema
    @link(
      url: "https://specs.apollo.dev/federation/v2.5"
      import: ["@key", "@composeDirective"]
    )
    @link(url: "https://myspecs.dev/access/v1.0", import: ["@access"])
    @composeDirective(name: "@access")

  directive @access(scope: Scope! = PUBLIC) on FIELD_DEFINITION
  enum Scope {
    PUBLIC
    PRIVATE
  }

  type Query {
    hello: String @access
  }
  ```

  Previously, the "PUBLIC" default value in the above example would not be set in the composed result.

## 0.23.1

### Patch Changes

- [#307](https://github.com/graphql-hive/federation-composition/pull/307) [`b3367b4`](https://github.com/graphql-hive/federation-composition/commit/b3367b42e7ae15c37e438e46345430ef819e0982) Thanks [@jdolle](https://github.com/jdolle)! - Set external to true for external fields that are not in the key, but are used in keys for other graphs

## 0.23.0

### Minor Changes

- [#306](https://github.com/graphql-hive/federation-composition/pull/306) [`68cace8`](https://github.com/graphql-hive/federation-composition/commit/68cace83bac196ddade710af9fdebc7661082bf1) Thanks [@jdolle](https://github.com/jdolle)! - Support oneOf directive without using composeDirective

## 0.22.3

### Patch Changes

- [#299](https://github.com/graphql-hive/federation-composition/pull/299) [`c417891`](https://github.com/graphql-hive/federation-composition/commit/c417891d8e539e9ddccee0436d160a6cb645e388) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Fix `REQUIRED_INACCESSIBLE` composition rule reporting a composition error if `@inaccessible` is applied on a non-nullable field with a default value.

  In the following example schema the `Query.ping(message:)` argument no longer raises `REQUIRED_INACCESSIBLE`, as a default value for the argument is provided. The same behaviour applies for input type fields.

  ```graphql
  extend schema
    @link(
      url: "https://specs.apollo.dev/federation/v2.9"
      import: ["@inaccessible"]
    )

  type Query {
    ping(message: String! = "pong" @inaccessible): String!
  }
  ```

## 0.22.2

### Patch Changes

- [#295](https://github.com/graphql-hive/federation-composition/pull/295) [`fffe987`](https://github.com/graphql-hive/federation-composition/commit/fffe98742a4e2fb4b3fd481dbb321aac406e370a) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Fix schema contract composition applying `@inaccessible` on the federation types `ContextArgument` and `FieldValue` on the supergraph SDL.

  This mitigates the following error in apollo-router upon processing the supergraph:

  ```
  could not create router: Api error(s): The supergraph schema failed to produce a valid API schema: The following errors occurred:
    - Core feature type `join__ContextArgument` cannot use @inaccessible.
    - Core feature type `join__FieldValue` cannot use @inaccessible.
  ```

## 0.22.1

### Patch Changes

- [#291](https://github.com/graphql-hive/federation-composition/pull/291) [`ec0ef84`](https://github.com/graphql-hive/federation-composition/commit/ec0ef84413acc84167db0ca45f96ee7c1aefb64a) Thanks [@jdolle](https://github.com/jdolle)! - Support "file:" protocol and non-RFC 3986 in imported "link" url argument

- [#282](https://github.com/graphql-hive/federation-composition/pull/282) [`e507fdd`](https://github.com/graphql-hive/federation-composition/commit/e507fdd84a5cbc4168a27b864b4fbcdb00548b87) Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fix supergraph `@join__field` emission for Federation v1 `@external` fields and improve override/requires edge-case handling.
  - Drop Federation v1 `@join__field(external: true)` fields based on key usage in the subgraph instead of aggregated field key usage across subgraphs.
  - Avoid emitting redundant `@join__field(external: true)` metadata when a field is only required through overridden paths.
  - Tighten `@join__field` emission around `@override` and interface type fields.

## 0.22.0

### Minor Changes

- [#267](https://github.com/graphql-hive/federation-composition/pull/267) [`3e232fa`](https://github.com/graphql-hive/federation-composition/commit/3e232fa3faf4263ec8c4daa730d8cfe5f5f78e46) Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fix supergraph `@join__field` generation for `@override` + `@requires` migrations and add a progressive override restriction.

  When a field with `@requires` is overridden, composition now ignores `@requires` usage coming only from the overridden source field when deciding whether to keep `@join__field(..., external: true)`. This prevents stale external annotations in the supergraph.

  Also, progressive override (`@override(..., label: ...)`) is now rejected when the overridden source field uses `@requires` (error code: `OVERRIDE_COLLISION_WITH_ANOTHER_DIRECTIVE`). Non-progressive override behavior is unchanged.

## 0.21.3

### Patch Changes

- [#248](https://github.com/graphql-hive/federation-composition/pull/248) [`9535d50`](https://github.com/graphql-hive/federation-composition/commit/9535d5091af7e1b1f56078c6a529c636f514e3af) Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fix access validation on union members when selecting `__typename` in `@requires` directives.

  The `@requires` directive validation rule (`AuthOnRequiresRule`) was not checking authorization requirements for `__typename` selections on and types. When `__typename` on a union type was selected, code would throw an unexpected error.

## 0.21.2

### Patch Changes

- [#241](https://github.com/graphql-hive/federation-composition/pull/241) [`c6e26ed`](https://github.com/graphql-hive/federation-composition/commit/c6e26ed001fb5116cabac08a55e5ed97654e129f) Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fixes a bug in `@key` directive validation where an error was incorrectly reported for interfaces implementing another interface with a `@key`. The validation now correctly applies only to object types implementing the interface.

## 0.21.1

### Patch Changes

- [#230](https://github.com/graphql-hive/federation-composition/pull/230) [`2b34f17`](https://github.com/graphql-hive/federation-composition/commit/2b34f1779895590f298dbfc3d745feef24a5dc28) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Prevent subgraph-specific federation types and scalars being re-declared within the subgraph leaking into the supergraph.

## 0.21.0

### Minor Changes

- [#215](https://github.com/graphql-hive/federation-composition/pull/215) [`5edf421`](https://github.com/graphql-hive/federation-composition/commit/5edf421e0a249653ac47c801b4873dc4ba08a673) Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - **Enforce correct placement of auth directives.** A new validation rule (`AUTH_REQUIREMENTS_APPLIED_ON_INTERFACE`) rejects any attempt to put these directives on interfaces, interface fields or interface objects.

  **Add transitive-auth requirements checking.** A new rule verifies that any field using `@requires` specifies at least the auth requirements of the fields it selects. If a field doesn't carry forward the `@authenticated`, `@requiresScopes` or `@policy` requirements of its dependencies, composition fails with a `MISSING_TRANSITIVE_AUTH_REQUIREMENTS` error.

  **Propagate auth requirements through interface hierarchies.** Interface types and fields now inherit `@authenticated`, `@requiresScopes` and `@policy` from the object types that implement them.

- [#215](https://github.com/graphql-hive/federation-composition/pull/215) [`5edf421`](https://github.com/graphql-hive/federation-composition/commit/5edf421e0a249653ac47c801b4873dc4ba08a673) Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Disallowed using `@cost` on interfaces - you can no longer place `@cost` on an interface type, its fields, or field arguments. Composition now fails with a clear error instead of accepting it silently.

  The `@listSize` directive now validates that `sizedFields` point to list fields, not integer counters (e.g., use `edges` instead of `count`).

  Added validation for `slicingArguments` in `@listSize`. Only arguments that exist in all subgraphs are kept, invalid ones trigger an error.

### Patch Changes

- [#215](https://github.com/graphql-hive/federation-composition/pull/215) [`5edf421`](https://github.com/graphql-hive/federation-composition/commit/5edf421e0a249653ac47c801b4873dc4ba08a673) Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - The `EXTERNAL_MISSING_ON_BASE` rule has been updated to handle `@interfaceObject` corner‑cases, like `@external` fields on object types, but provided by interface objects, were triggering false positives.

## 0.20.2

### Patch Changes

- [#198](https://github.com/graphql-hive/federation-composition/pull/198) [`1b98c17`](https://github.com/graphql-hive/federation-composition/commit/1b98c17d0e572fbcccbc150eeca8c4fe66f4d719) Thanks [@User!](https://github.com/User!), [@User!](https://github.com/User!)! - Fix public schema SDL in case a object type implements an inaccessible interface.

  Composing the following subgraph:

  ```graphql
  schema
    @link(
      url: "https://specs.apollo.dev/federation/v2.3"
      import: ["@inaccessible"]
    ) {
    query: Query
  }

  type Query {

  }

  interface Node @inaccessible {
    id: ID!
  }

  type User implements Node {
    id: ID!
  }
  ```

  now result in the following valid public SDL:

  ```diff
    type Query {

    }

  - type User implements Node {
  + type User {
      id: ID!
    }
  ```

## 0.20.1

### Patch Changes

- [#185](https://github.com/graphql-hive/federation-composition/pull/185) [`5e3cb1a`](https://github.com/graphql-hive/federation-composition/commit/5e3cb1aa96f42bb6719c31e2dc8205afcdaba389) Thanks [@jdolle](https://github.com/jdolle)! - tag extraction respects @external on parent

- [#186](https://github.com/graphql-hive/federation-composition/pull/186) [`2a1475f`](https://github.com/graphql-hive/federation-composition/commit/2a1475f8bb1c0711108965b6173212ca288e9229) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Fix failing satisfiability check for interface types.

- [#167](https://github.com/graphql-hive/federation-composition/pull/167) [`3e224c8`](https://github.com/graphql-hive/federation-composition/commit/3e224c860e5edc6ef0fe73449f10895972472a18) Thanks [@jdolle](https://github.com/jdolle)! - Respect @external on parent type

## 0.20.0

### Minor Changes

- [#180](https://github.com/graphql-hive/federation-composition/pull/180) [`a208f1c`](https://github.com/graphql-hive/federation-composition/commit/a208f1cd72bb8bff2a350d0e14284c1a00644225) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Add `composeSchemaContract` function for composing schema contracts.

  Running the following script:

  ```ts
  import { composeSchemaContract } from "@theguild/federation-composition";
  import { parse } from "graphql";

  const result = composeSchemaContract(
    [
      {
        name: "a",
        typeDefs: parse(/* GraphQL */ `
          type Query {
            a: String @tag(name: "public")
          }
        `),
        url: "a.localhost",
      },
      {
        name: "b",
        typeDefs: parse(/* GraphQL */ `
          type Query {
            b: String
          }
        `),
        url: "b.localhost",
      },
    ],
    /** Tags to include and exclude */
    {
      include: new Set(["public"]),
      exclude: new Set(),
    },
    /** Exclude unreachable types */
    true,
  );

  console.log(result.publicSdl);
  ```

  Will result in the output containing only the fields tagged with `public`:

  ```graphql
  type Query {
    a: String!
  }
  ```

## 0.19.1

### Patch Changes

- [#149](https://github.com/graphql-hive/federation-composition/pull/149) [`9ae49e3`](https://github.com/graphql-hive/federation-composition/commit/9ae49e336eed84c32a810311dd05ab6abe5e7e33) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Fix external key fields on extended object types raising composition errors.

## 0.19.0

### Minor Changes

- [#156](https://github.com/graphql-hive/federation-composition/pull/156) [`46cb6bc`](https://github.com/graphql-hive/federation-composition/commit/46cb6bc1d45c6927e33d012a20c379992e53fdd2) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Support composing executable directive definitions within subgraphs into the supergraph.

## 0.18.5

### Patch Changes

- [#151](https://github.com/graphql-hive/federation-composition/pull/151) [`f9b9908`](https://github.com/graphql-hive/federation-composition/commit/f9b9908fcbfff601c53c8310bbd427c594919202) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Fix issue where the satisfiability check raised an exception for fields that share different object type and interface definitions across subgraphs.

- [#152](https://github.com/graphql-hive/federation-composition/pull/152) [`e4440a1`](https://github.com/graphql-hive/federation-composition/commit/e4440a1f3c4d33de478b67cd5ea2c3e806620f3c) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Fix issue where scalar type marked with `@inaccessible` does not fail the composition if all usages are not marked with `@inaccessible`.

  Composing the following subgraphs resulted in an invalid supergraph instead of failing the composition.

  ```graphql
  # Subgraph A
  extend schema
    @link(
      url: "https://specs.apollo.dev/federation/v2.9"
      import: ["@inaccessible"]
    )

  type Query {
    a: Foo
  }

  scalar Foo
  ```

  ```graphql
  # Subgraph B
  extend schema
    @link(
      url: "https://specs.apollo.dev/federation/v2.9"
      import: ["@inaccessible"]
    )

  type Query {
    b: String
  }

  scalar Foo @inaccessible
  ```

  Now it correctly raises a composition error with the message `Type "Foo" is @inaccessible but is referenced by "Query.a", which is in the API schema.`.

## 0.18.4

### Patch Changes

- [#146](https://github.com/graphql-hive/federation-composition/pull/146) [`55b48e9`](https://github.com/graphql-hive/federation-composition/commit/55b48e942ed58084fe56e33f15e3454b43c2ec24) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Resolve usage of `@requires` `FieldSet` with a union field selection to raise an `EXTERNAL_UNUSED` error.

- [#150](https://github.com/graphql-hive/federation-composition/pull/150) [`9bd8016`](https://github.com/graphql-hive/federation-composition/commit/9bd80160ab12d0ae9bbcc283c0bacc02a8830d8b) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Fix incorrectly raised `IMPLEMENTED_BY_INACCESSIBLE` error for inaccessible object fields where the object type is inaccessible.

  For example the following subgraph, will no longer result in the error `Field B.id is @inaccessible but implements the interface field Node.id, which is in the API schema.`.

  ```graphql
  schema
    @link(url: "https://specs.apollo.dev/federation/v2.9", import: ["@tag"]) {
    query: Query
  }

  type Query {
    b(id: ID! @federation__inaccessible): B @federation__inaccessible
    a(id: ID!): A
  }

  type B implements Node @federation__inaccessible {
    id: ID! @federation__inaccessible
  }

  type A implements Node {
    id: ID!
  }

  interface Node {
    id: ID!
  }
  ```

- [#147](https://github.com/graphql-hive/federation-composition/pull/147) [`8c5bc0c`](https://github.com/graphql-hive/federation-composition/commit/8c5bc0cf5744c0ee54ca71a30e19ef07baad742d) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Add support for `@provides` fragment selection sets on union type fields.

  ```graphql
  type Query {
    media: [Media] @shareable @provides(fields: "... on Book { title }")
  }
  union Media = Book | Movie
  ```

## 0.18.3

### Patch Changes

- [#143](https://github.com/graphql-hive/federation-composition/pull/143) [`bcea968`](https://github.com/graphql-hive/federation-composition/commit/bcea96897579bd92944a0b64608102f56548bacc) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Do not throw an error when encountering invalid usage of `@tag` directive within subgraphs.

## 0.18.2

### Patch Changes

- [#141](https://github.com/graphql-hive/federation-composition/pull/141) [`fdb491f`](https://github.com/graphql-hive/federation-composition/commit/fdb491ffb483119dda33791f37ec20d4cb01153e) Thanks [@ardatan](https://github.com/ardatan)! - Fixes the issue where the composition gives errors in case of the following:

  ```graphql
  extend schema
    @link(
      url: "https://specs.apollo.dev/federation/v2.7"
      import: ["@key", "@composeDirective"]
    )
    @link(url: "https://myspecs.dev/myDirective/v1.0", import: ["@myDirective"])
    @composeDirective(name: "@myDirective")

  directive @myDirective(myarg: [MyEnum!]!) on OBJECT # A directive with a non-nullable list argument of non-nullable enums
  enum MyEnum {
    MY_ENUM_VALUE
  }
  type Query {
    myRootField: MyObject
  }

  type MyObject @myDirective(myarg: []) {
    myField: String
  }
  ```

## 0.18.1

### Patch Changes

- [#129](https://github.com/graphql-hive/federation-composition/pull/129) [`9382277`](https://github.com/graphql-hive/federation-composition/commit/9382277ae4077c6f3d9783df2664e68481618d65) Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Ensure nested key fields are marked as `@shareable`

- [#132](https://github.com/graphql-hive/federation-composition/pull/132) [`ae3152c`](https://github.com/graphql-hive/federation-composition/commit/ae3152c5e829a1278de9839f8bef3bbeb0472947) Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Stop collecting paths when a leaf field was reached

- [#132](https://github.com/graphql-hive/federation-composition/pull/132) [`ae3152c`](https://github.com/graphql-hive/federation-composition/commit/ae3152c5e829a1278de9839f8bef3bbeb0472947) Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Avoid infinite loop when entity field returns itself

## 0.18.0

### Minor Changes

- Support progressive overrides (`@override(label: "<value>")`)

## Patch Changes

- Performance improvements (lazy compute of errors), especially noticeable in large schemas (2s -> 600ms)

## 0.17.0

### Minor Changes

- Allow to use `@composeDirective` on a built-in scalar (like `@oneOf`)

## 0.16.0

### Minor Changes

- Allow to use v2.7, but not progressive `@override` labels
- Allow to use v2.8, but not `@context` and `@fromContext` directives
- Support `@cost` and `@listSize` directives
- Add `extractLinkImplementations` function to extract information about applied specs (`@link`)

### Patch Changes

- Reuse type and direcive definitions from the composition logic to detect a supergraph spec in an SDL or transform a supergraph to a public schema

## 0.15.0

### Minor Changes

- Implement rule for `IMPLEMENTED_BY_INACCESSIBLE` error code.

## 0.14.5

### Patch Changes

- [#87](https://github.com/the-guild-org/federation/pull/87) [`9c26af9`](https://github.com/the-guild-org/federation/commit/9c26af9ff1181bf566ea45fd9b74023a16ddf410) Thanks [@n1ru4l](https://github.com/n1ru4l)! - Do not raise `DEFAULT_VALUE_USES_INACCESSIBLE` for inaccessible default value on inaccessible field.

## 0.14.4

### Patch Changes

- [#82](https://github.com/the-guild-org/federation/pull/82) [`7d640bf`](https://github.com/the-guild-org/federation/commit/7d640bf468b17d97179cf6c76362cbf0f7b4587f) Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fix a child data type field not being accessible via interfaceObject

- [#81](https://github.com/the-guild-org/federation/pull/81) [`ded4b47`](https://github.com/the-guild-org/federation/commit/ded4b4786c74e1172a2aa3ace781303b08618536) Thanks [@ardatan](https://github.com/ardatan)! - Respect inaccessible enum values while creating the public schema from the supergraph AST

## 0.14.3

### Patch Changes

- [#78](https://github.com/the-guild-org/federation/pull/78) [`4e25e6d`](https://github.com/the-guild-org/federation/commit/4e25e6d4f3a3aac9a1cfaae78d2775e9d050ce7a) Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - `transformSupergraphToPublicSchema` removes now `@policy`, `@requiresScopes` and `@authenticated`

## 0.14.2

### Patch Changes

- [#76](https://github.com/the-guild-org/federation/pull/76) [`a3cb724`](https://github.com/the-guild-org/federation/commit/a3cb7241dc1e07e8f8c0f2e0c2908a68c55f66d9) Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fix a missing `@join__field` on a query field where `@override` is used, but not in all subgraphs.

## 0.14.1

### Patch Changes

- [#74](https://github.com/the-guild-org/federation/pull/74) [`7456d14`](https://github.com/the-guild-org/federation/commit/7456d146720f22b48ea883c4b9790ff222efe9e1) Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Show TYPE_KIND_MISMATCH and ignore INTERFACE_FIELD_NO_IMPLEM when there is a type kind mismatch

## 0.14.0

### Minor Changes

- [#72](https://github.com/the-guild-org/federation/pull/72) [`780892d`](https://github.com/the-guild-org/federation/commit/780892d4a00a296daab5bee895c39cc031cf2061) Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Support directives on enum values and unions

## 0.13.0

### Minor Changes

- [#70](https://github.com/the-guild-org/federation/pull/70) [`627dea9`](https://github.com/the-guild-org/federation/commit/627dea925bfb6826c485c0b5c8053cb0faffa43c) Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Support directives on enum type definitions and extensions

## 0.12.1

### Patch Changes

- [#68](https://github.com/the-guild-org/federation/pull/68) [`51dd57a`](https://github.com/the-guild-org/federation/commit/51dd57a1710564f436a346b3bada7b921fc73f05) Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Unknown types are now always reported as GraphQLError (previously in some logic paths, it was an
  exception).

## 0.12.0

### Minor Changes

- [#66](https://github.com/the-guild-org/federation/pull/66) [`7603a4e`](https://github.com/the-guild-org/federation/commit/7603a4e1d439038816b43773617d756f1cb8a0f9) Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Support INTERFACE_FIELD_NO_IMPLEM

## 0.11.4

### Patch Changes

- [#64](https://github.com/the-guild-org/federation/pull/64)
  [`9ec8078`](https://github.com/the-guild-org/federation/commit/9ec80789a8e4926c04dc77d5f5b85347d5934c76)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - fix: detect incorrect subtypes of
  interface fields across subgraphs

## 0.11.3

### Patch Changes

- [#62](https://github.com/the-guild-org/federation/pull/62)
  [`e50bc90`](https://github.com/the-guild-org/federation/commit/e50bc90d4dc65769dbe44fa01994148d968755dc)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fix: do not expose `federation__Scope`
  and `federation__Policy` scalar definitions to a supergraph

## 0.11.2

### Patch Changes

- [#60](https://github.com/the-guild-org/federation/pull/60)
  [`2f7fef1`](https://github.com/the-guild-org/federation/commit/2f7fef10409a25f8366182448a48e72d5451abf9)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Normalize enum values to be printed as
  enum values in Supergraph SDL, even if the user's subgraph schema has them as strings

## 0.11.1

### Patch Changes

- [#58](https://github.com/the-guild-org/federation/pull/58)
  [`ab707b9`](https://github.com/the-guild-org/federation/commit/ab707b9517c141377ab10d46ec6ce2efa1401450)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Support directives on Input Object
  types

## 0.11.0

### Minor Changes

- [#52](https://github.com/the-guild-org/federation/pull/52)
  [`589effd`](https://github.com/the-guild-org/federation/commit/589effd5b82286704db2a4678bf47ffe33e01c0d)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Support @interfaceObject directive

### Patch Changes

- [#52](https://github.com/the-guild-org/federation/pull/52)
  [`589effd`](https://github.com/the-guild-org/federation/commit/589effd5b82286704db2a4678bf47ffe33e01c0d)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Improve
  INTERFACE_KEY_MISSING_IMPLEMENTATION_TYPE

## 0.10.1

### Patch Changes

- [#55](https://github.com/the-guild-org/federation/pull/55)
  [`5c4431d`](https://github.com/the-guild-org/federation/commit/5c4431da9ce343d3bb7bf9db30b6e2ceb026e2e3)
  Thanks [@n1ru4l](https://github.com/n1ru4l)! - fix esm support

## 0.10.0

### Minor Changes

- [#51](https://github.com/the-guild-org/federation/pull/51)
  [`8cd5287`](https://github.com/the-guild-org/federation/commit/8cd52870faa34ca174bc31a79c41d11b66197464)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Proper implementation of
  SATISFIABILITY_ERROR

### Patch Changes

- [#51](https://github.com/the-guild-org/federation/pull/51)
  [`8cd5287`](https://github.com/the-guild-org/federation/commit/8cd52870faa34ca174bc31a79c41d11b66197464)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fix REQUIRES_FIELDS_MISSING_EXTERNAL in
  Fed v1

- [#51](https://github.com/the-guild-org/federation/pull/51)
  [`8cd5287`](https://github.com/the-guild-org/federation/commit/8cd52870faa34ca174bc31a79c41d11b66197464)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fix FIELD_TYPE_MISMATCH for unions and
  union members

- [#51](https://github.com/the-guild-org/federation/pull/51)
  [`8cd5287`](https://github.com/the-guild-org/federation/commit/8cd52870faa34ca174bc31a79c41d11b66197464)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fix PROVIDES_FIELDS_MISSING_EXTERNAL in
  Fed v1

- [#51](https://github.com/the-guild-org/federation/pull/51)
  [`8cd5287`](https://github.com/the-guild-org/federation/commit/8cd52870faa34ca174bc31a79c41d11b66197464)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fix REQUIRES_INVALID_FIELDS_TYPE for
  enum value

## 0.9.0

### Minor Changes

- [#49](https://github.com/the-guild-org/federation/pull/49)
  [`d6da339`](https://github.com/the-guild-org/federation/commit/d6da339adf8e1e8b71a06a60e0defb3b12ff0df8)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Adds CompositionSuccess.publicSdl - SDL
  with only the queryable fields

## 0.8.2

### Patch Changes

- [#46](https://github.com/the-guild-org/federation/pull/46)
  [`cfa9950`](https://github.com/the-guild-org/federation/commit/cfa9950c513747b26e4fd67412a9e0d5b931c6c0)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Add `requiresScopes__Scope` and
  `policy__Policy` to `transformSupergraphToPublicSchema`

- [#44](https://github.com/the-guild-org/federation/pull/44)
  [`de983b0`](https://github.com/the-guild-org/federation/commit/de983b02479bdb4aee80bd42f6faece62586a45f)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Add containsSupergraphSpec to detect if
  Supergraph related scalars, enums or directives are used

## 0.8.1

### Patch Changes

- [#42](https://github.com/the-guild-org/federation/pull/42)
  [`f858c3f`](https://github.com/the-guild-org/federation/commit/f858c3fd1fac62915cf2d354f5bf001a369104b9)
  Thanks [@n1ru4l](https://github.com/n1ru4l)! - Fix REQUIRED_INACCESSIBLE occurring on inaccessible
  fields/input types

## 0.8.0

### Minor Changes

- [#40](https://github.com/the-guild-org/federation/pull/40)
  [`4cba351`](https://github.com/the-guild-org/federation/commit/4cba35100e751fee5a9e531931b85d586f35a01c)
  Thanks [@n1ru4l](https://github.com/n1ru4l)! - Implement validation rules for
  `REQUIRED_INACCESSIBLE` for input types and field arguments.

## 0.7.1

### Patch Changes

- [#36](https://github.com/the-guild-org/federation/pull/36)
  [`fdba937`](https://github.com/the-guild-org/federation/commit/fdba937f5a3fd6317d08a496129d4242f2c38df4)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Visit every field in provides and
  requires directives

- [#36](https://github.com/the-guild-org/federation/pull/36)
  [`fdba937`](https://github.com/the-guild-org/federation/commit/fdba937f5a3fd6317d08a496129d4242f2c38df4)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fix unnecessary
  join\_\_field(override:) on Query fields when it points to non-existing subgraph

- [#36](https://github.com/the-guild-org/federation/pull/36)
  [`fdba937`](https://github.com/the-guild-org/federation/commit/fdba937f5a3fd6317d08a496129d4242f2c38df4)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Deduplicate composed directives

- [#39](https://github.com/the-guild-org/federation/pull/39)
  [`e77eb2c`](https://github.com/the-guild-org/federation/commit/e77eb2c4e7d4ab09aeb08946d9c241e4d5b7757b)
  Thanks [@n1ru4l](https://github.com/n1ru4l)! - Ignore inaccessible field arguments within the
  `DEFAULT_VALUE_USES_INACCESSIBLE` rule.

  Fixes an issue where an inaccessible field argument uses a default value that is inaccessible
  would cause a false error.

  ```graphql
  type User @key(fields: "id") {
    id: ID
    friends(type: FriendType = FAMILY @inaccessible): [User!]!
  }

  enum FriendType {
    FAMILY @inaccessible
    FRIEND
  }
  ```

- [#36](https://github.com/the-guild-org/federation/pull/36)
  [`fdba937`](https://github.com/the-guild-org/federation/commit/fdba937f5a3fd6317d08a496129d4242f2c38df4)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Remove duplicated link spec definitions

- [#36](https://github.com/the-guild-org/federation/pull/36)
  [`fdba937`](https://github.com/the-guild-org/federation/commit/fdba937f5a3fd6317d08a496129d4242f2c38df4)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Drop unused fields marked with
  @external only in a single type in Fed v1

- [`220dfc0`](https://github.com/the-guild-org/federation/commit/220dfc0a760da4cb94c811a113641c16212868a7)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fix missing usedOverridden on
  non-external key field

## 0.7.0

### Minor Changes

- [`88a3fd0`](https://github.com/the-guild-org/federation/commit/88a3fd0bcda6f8f8fbd90c8829be6809c60d368e)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Validate directive definitions

### Patch Changes

- [`a578a92`](https://github.com/the-guild-org/federation/commit/a578a9298a71c532a3f81234d182656e2a327091)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fix missing @join\_\_field on
  non-external, but shareable fields, with @override in some graphs

- [`56b6c95`](https://github.com/the-guild-org/federation/commit/56b6c9526a071dd0676024c88a273f04e58968a7)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fix FIELD_TYPE_MISMATCH - support
  [User!] vs [User] in output types

- [`a578a92`](https://github.com/the-guild-org/federation/commit/a578a9298a71c532a3f81234d182656e2a327091)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Support @join\_\_field(usedOverridden:)

- [`ee34815`](https://github.com/the-guild-org/federation/commit/ee348151caf0d7fe0a3099c8765d2f89f714f584)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fix ProvidedArgumentsOnDirectivesRule
  and allow to use "[]" when "[String]" is expected

- [`a578a92`](https://github.com/the-guild-org/federation/commit/a578a9298a71c532a3f81234d182656e2a327091)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - delete subgraph spec according to
  schema definition/extension object

- [`88a3fd0`](https://github.com/the-guild-org/federation/commit/88a3fd0bcda6f8f8fbd90c8829be6809c60d368e)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - fix: allow to overwrite specified
  directives

- [`a578a92`](https://github.com/the-guild-org/federation/commit/a578a9298a71c532a3f81234d182656e2a327091)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Ignore inaccessible enum values in
  ENUM_VALUE_MISMATCH rule

- [`56b6c95`](https://github.com/the-guild-org/federation/commit/56b6c9526a071dd0676024c88a273f04e58968a7)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Improve SATISFIABILITY_ERROR - resolve
  query path step by step

- [`a578a92`](https://github.com/the-guild-org/federation/commit/a578a9298a71c532a3f81234d182656e2a327091)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fix description of fields with
  @override

- [`a578a92`](https://github.com/the-guild-org/federation/commit/a578a9298a71c532a3f81234d182656e2a327091)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Allow @key(fields: ["a", "b"]) in
  Federation v1

- [`56b6c95`](https://github.com/the-guild-org/federation/commit/56b6c9526a071dd0676024c88a273f04e58968a7)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fix unnecessary join\_\_field(external)
  for extension type where field is not needed by the query planner

- [`56b6c95`](https://github.com/the-guild-org/federation/commit/56b6c9526a071dd0676024c88a273f04e58968a7)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fix unnecessary join\_\_field(external:
  true) on key fields

- [`a8a253d`](https://github.com/the-guild-org/federation/commit/a8a253d9a7181f12583699652b3ecd4cfb2ed302)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - SATISFIABILITY_ERROR improvements

- [`a578a92`](https://github.com/the-guild-org/federation/commit/a578a9298a71c532a3f81234d182656e2a327091)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fix @join\_\_field(external: true)
  missing when field is overridden

- [`56b6c95`](https://github.com/the-guild-org/federation/commit/56b6c9526a071dd0676024c88a273f04e58968a7)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Improve SATISFIABILITY_ERROR - check
  satisfiability of non-entity types

## 0.6.2

### Patch Changes

- [`1ddf34e`](https://github.com/the-guild-org/federation/commit/1ddf34e0d3e55815cf2d9393a4ea58547cf2157e)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fix EXTERNAL_ARGUMENT_MISSING - include
  nullable arguments as well

- [`1ddf34e`](https://github.com/the-guild-org/federation/commit/1ddf34e0d3e55815cf2d9393a4ea58547cf2157e)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Merge type definitions and type
  extensions when validating fields used in @requires, @provides and @key

- [`2525a24`](https://github.com/the-guild-org/federation/commit/2525a24e07f758d9b6898aa11f885bafd90e504e)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Support [T!]! type in @key(fields),
  @provides(fields) and @requires(fields)

## 0.6.1

### Patch Changes

- [`55343ba`](https://github.com/the-guild-org/federation/commit/55343baf4a71984bc938c0f89d49a86bb8407a26)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fix missing join\_\_field

- [`55343ba`](https://github.com/the-guild-org/federation/commit/55343baf4a71984bc938c0f89d49a86bb8407a26)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fix default values

- [`55343ba`](https://github.com/the-guild-org/federation/commit/55343baf4a71984bc938c0f89d49a86bb8407a26)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - fix: cannot move subgraphs without @key
  and common query path

- [`55343ba`](https://github.com/the-guild-org/federation/commit/55343baf4a71984bc938c0f89d49a86bb8407a26)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Ignore specified directives and scalars
  when printing supergraph

## 0.6.0

### Minor Changes

- [`9195942`](https://github.com/the-guild-org/federation/commit/9195942c97646d5bcd326632358713a8676115b3)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Detect composed directives without spec

### Patch Changes

- [`3196317`](https://github.com/the-guild-org/federation/commit/3196317a479d289d52f051255c5d24db1c673936)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fix field sharing logic for Federation
  v1

- [`af15843`](https://github.com/the-guild-org/federation/commit/af15843269c919ead82cec7d8c37d61c9bcde9ec)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fix OVERRIDE_SOURCE_HAS_OVERRIDE rule
  to find circular refs

- [`c182a8a`](https://github.com/the-guild-org/federation/commit/c182a8a581fcc1cff2e08253b70f39592ed796b7)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fix discoverability of directive
  definitions

- [`c182a8a`](https://github.com/the-guild-org/federation/commit/c182a8a581fcc1cff2e08253b70f39592ed796b7)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fix descriptions on arguments of object
  type fields

- [`cab3b49`](https://github.com/the-guild-org/federation/commit/cab3b49195a8a2e920c4d1d08ddb4bd030e8b3b8)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fix adding unnecessary
  `@join__type(extension:true)`

- [`af15843`](https://github.com/the-guild-org/federation/commit/af15843269c919ead82cec7d8c37d61c9bcde9ec)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Prevent shareable fields on root level
  subscription object

## 0.5.0

### Minor Changes

- [#28](https://github.com/the-guild-org/federation/pull/28)
  [`21fa482`](https://github.com/the-guild-org/federation/commit/21fa482171d286f94cecd57b10461a30d0044b64)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Support v2.4, v2.5 and v2.6

## 0.4.0

### Minor Changes

- [#25](https://github.com/the-guild-org/federation/pull/25)
  [`c17a037`](https://github.com/the-guild-org/federation/commit/c17a037f8ed1ce151bac275a3a31f3d4cd2d0728)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - PROVIDES_INVALID_FIELDS: empty
  selection set

### Patch Changes

- [#26](https://github.com/the-guild-org/federation/pull/26)
  [`3c45c20`](https://github.com/the-guild-org/federation/commit/3c45c20e7356d5a133dd8c0fa0dcc549538f7718)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - INVALID_FIELD_SHARING: adjust the check
  to detect valid override directive

## 0.3.0

### Minor Changes

- [#23](https://github.com/the-guild-org/federation/pull/23)
  [`2d72e03`](https://github.com/the-guild-org/federation/commit/2d72e039929022d3eefedacdc6e5a7a1d85f7650)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Add sortSDL function to sort
  DocumentNode (type system definitions and extensions)

## 0.2.0

### Minor Changes

- [#21](https://github.com/the-guild-org/federation/pull/21)
  [`443283e`](https://github.com/the-guild-org/federation/commit/443283e22e89934a268b7a6318c02ffc3bfbf464)
  Thanks [@n1ru4l](https://github.com/n1ru4l)! - Remove `stripFederationFromSupergraph` in favor of
  `transformSupergraphToPublicSchema`.

  Instead of stripping only federation specific types, `transformSupergraphToPublicSchema` yields
  the public api schema as served by the gateway.

## 0.1.4

### Patch Changes

- [#19](https://github.com/the-guild-org/federation/pull/19)
  [`e0ef0bb`](https://github.com/the-guild-org/federation/commit/e0ef0bb1201225aa2f1e5b400803c07eeed6b29a)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Make `stripFederationFromSupergraph`
  less strict and remove only Federation directives

## 0.1.3

### Patch Changes

- [#17](https://github.com/the-guild-org/federation/pull/17)
  [`a508ad2`](https://github.com/the-guild-org/federation/commit/a508ad247773e0bacca1773cafd2b7a39d93b4e7)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - SATISFIABILITY_ERROR - allow to resolve
  a field via entity type's child

## 0.1.2

### Patch Changes

- [#15](https://github.com/the-guild-org/federation/pull/15)
  [`37e164c`](https://github.com/the-guild-org/federation/commit/37e164c66c0c3219791e4c074a602774accd08b2)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Add join**FieldSet, link**Import,
  link\_\_Purpose to stripFederationFromSupergraph

## 0.1.1

### Patch Changes

- [#12](https://github.com/the-guild-org/federation/pull/12)
  [`75d2117`](https://github.com/the-guild-org/federation/commit/75d2117dd6e5864888ed6c336aec1a334902c845)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Add repository to package.json

## 0.1.0

### Minor Changes

- [`8574d45`](https://github.com/the-guild-org/federation/commit/8574d455c9a5cc03190d12191c1b0a7ae29f85be)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Release v0.1.0

## 0.0.0

### Minor Changes

- [#9](https://github.com/the-guild-org/federation/pull/9)
  [`b37a82d`](https://github.com/the-guild-org/federation/commit/b37a82de85347866bf027f825c17be9f122d6ff9)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Initial version

### Patch Changes

- [`1196bde`](https://github.com/the-guild-org/federation/commit/1196bde67a6db8fe4eb32d2c1ad9dcd2a0793912)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Report error when interfaceObject
  directive is detected

- [`1196bde`](https://github.com/the-guild-org/federation/commit/1196bde67a6db8fe4eb32d2c1ad9dcd2a0793912)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Fix a case when all fields are marked
  as external and are only used by key directive

- [`1196bde`](https://github.com/the-guild-org/federation/commit/1196bde67a6db8fe4eb32d2c1ad9dcd2a0793912)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Init

- [`1196bde`](https://github.com/the-guild-org/federation/commit/1196bde67a6db8fe4eb32d2c1ad9dcd2a0793912)
  Thanks [@kamilkisiela](https://github.com/kamilkisiela)! - Add validateSubgraph function
