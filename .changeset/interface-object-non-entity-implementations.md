---
"@theguild/federation-composition": patch
---

Fix false-positive `SATISFIABILITY_ERROR` when non-entity types implementing an interface need to reach fields of an `@interfaceObject` type in another subgraph. Implementations only need to resolve the `@interfaceObject`'s key fields; they no longer have to be entities themselves.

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
