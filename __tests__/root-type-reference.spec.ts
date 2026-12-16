import { describe, test } from "vitest";
import {
  assertCompositionSuccess,
  graphql,
  testImplementations,
} from "./shared/testkit.js";

/**
 * A root type (e.g. `Query`) referenced from a non-root position must be
 * resolvable across subgraphs without a `@key`, as every subgraph exposes its
 * root type as an entry point. Apollo models this with `RootTypeResolution`
 * edges between root types of the same kind in every subgraph.
 */
testImplementations((api) => {
  describe("root type referenced by another type", () => {
    test("Query returned by a mutation payload (viewer pattern)", () => {
      const result = api.composeServices([
        {
          name: "one",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )

            type Query {
              user(id: ID!): User
            }

            type User @key(fields: "id") {
              id: ID!
              name: String
            }
          `,
        },
        {
          name: "two",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )

            type Query {
              foo: String
            }

            type Mutation {
              doSomething: DoSomethingPayload
            }

            type DoSomethingPayload {
              query: Query
            }
          `,
        },
      ]);

      assertCompositionSuccess(result);
    });

    test("Query referenced from a Query field (viewer field)", () => {
      const result = api.composeServices([
        {
          name: "one",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )

            type Query {
              user(id: ID!): User
            }

            type User @key(fields: "id") {
              id: ID!
              name: String
            }
          `,
        },
        {
          name: "two",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )

            type Query {
              viewer: Query!
            }
          `,
        },
      ]);

      assertCompositionSuccess(result);
    });

    test("Query referenced from an entity field", () => {
      const result = api.composeServices([
        {
          name: "one",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )

            type Query {
              hello: String
            }
          `,
        },
        {
          name: "two",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )

            type Query {
              product: Product
            }

            type Product @key(fields: "id") {
              id: ID!
              root: Query
            }
          `,
        },
      ]);

      assertCompositionSuccess(result);
    });

    test("Query referenced in multiple subgraphs, each reaching the other's fields", () => {
      const result = api.composeServices([
        {
          name: "one",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )

            type Query {
              a: String
            }

            type Mutation {
              mutateA: PayloadA
            }

            type PayloadA {
              query: Query
            }
          `,
        },
        {
          name: "two",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )

            type Query {
              b: String
            }

            type Mutation {
              mutateB: PayloadB
            }

            type PayloadB {
              query: Query
            }
          `,
        },
      ]);

      assertCompositionSuccess(result);
    });

    test("renamed root Query type referenced by another type", () => {
      const result = api.composeServices([
        {
          name: "one",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )

            schema {
              query: RootQuery
            }

            type RootQuery {
              user(id: ID!): User
            }

            type User @key(fields: "id") {
              id: ID!
              name: String
            }
          `,
        },
        {
          name: "two",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )

            type Query {
              foo: String
            }

            type Mutation {
              doSomething: DoSomethingPayload
            }

            type DoSomethingPayload {
              query: Query
            }
          `,
        },
      ]);

      assertCompositionSuccess(result);
    });

    test("Mutation referenced by another type", () => {
      const result = api.composeServices([
        {
          name: "one",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )

            type Query {
              hello: String
            }

            type Mutation {
              createUser(name: String!): User
            }

            type User @key(fields: "id") {
              id: ID!
              name: String
            }
          `,
        },
        {
          name: "two",
          typeDefs: graphql`
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )

            type Query {
              foo: String
            }

            type Mutation {
              doSomething: DoSomethingPayload
            }

            type DoSomethingPayload {
              mutation: Mutation
            }
          `,
        },
      ]);

      assertCompositionSuccess(result);
    });
  });
});
