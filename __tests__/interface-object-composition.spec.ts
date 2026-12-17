import { parse } from "graphql";
import { describe, expect, test } from "vitest";
import { assertCompositionFailure, assertCompositionSuccess } from "../src";
import { testImplementations } from "./shared/testkit";

testImplementations((api) => {
  describe("interface object composition", () => {
    test("if link directive is not present on all subgraphs, composition should fail", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@interfaceObject"]
              )

            type Query {
              hello: String
            }

            interface MyInterface @key(fields: "id") {
              id: ID!
              field: String
            }
          `),
        },
        {
          name: "b",
          typeDefs: parse(/* GraphQL */ `
            type Query {
              otherField: String
            }

            type MyInterface @key(fields: "id") @interfaceObject {
              id: ID!
              newField: String
            }
          `),
        },
      ]);

      assertCompositionFailure(result);

      expect(result.errors).toContainEqual(
        expect.objectContaining({
          message: `[b] Unknown directive "@interfaceObject". If you meant the "@interfaceObject" federation 2 directive, note that this schema is a federation 1 schema. To be a federation 2 schema, it needs to @link to the federation ${
            api.library === "apollo" ? "specifcation" : "specification"
          } v2.`,
          extensions: expect.objectContaining({
            code: "INVALID_GRAPHQL",
          }),
        }),
      );
    });

    test("link directive should have url pointing to federation > 2.3 to enable @interfaceObject on all subgraphs", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.1"
                import: ["@key", "@interfaceObject"]
              )

            type Query {
              hello: MyInterface
            }

            interface MyInterface @key(fields: "id") {
              id: ID!
              field: String
            }

            type MyType implements MyInterface @key(fields: "id") {
              id: ID!
              field: String
            }
          `),
        },
        {
          name: "b",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@interfaceObject"]
              )
            type Query {
              otherField: MyInterface
            }

            type MyInterface @key(fields: "id") @interfaceObject {
              id: ID!
              newField: String
            }
          `),
        },
      ]);
      assertCompositionFailure(result);
      expect(result.errors).toMatchInlineSnapshot(`
        [
          [GraphQLError: [a] Cannot import unknown element "@interfaceObject".],
        ]
      `);
    });

    test("@external + @requires + @interfaceObject", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@interfaceObject", "@shareable"]
              )

            type Query {
              hello: MyInterface
            }

            interface MyInterface @key(fields: "id") {
              id: ID!
              field: String
            }

            type MyType implements MyInterface @key(fields: "id") {
              id: ID!
              field: String @shareable
            }
          `),
        },
        {
          name: "b",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@interfaceObject"]
              )

            type MyInterface @key(fields: "id") @interfaceObject {
              id: ID!
              newField: String
            }
          `),
        },
        {
          name: "c",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: [
                  "@key"
                  "@interfaceObject"
                  "@shareable"
                  "@requires"
                  "@external"
                ]
              )

            type MyInterface
              @key(fields: "id", resolvable: false)
              @interfaceObject {
              id: ID!
              newField: String @external
              field: String @shareable @requires(fields: "newField")
            }
          `),
        },
      ]);

      assertCompositionSuccess(result);

      expect(result.supergraphSdl).toContainGraphQL(/* GraphQL */ `
        interface MyInterface
          @join__type(graph: A, key: "id")
          @join__type(graph: B, key: "id", isInterfaceObject: true)
          @join__type(
            graph: C
            key: "id"
            isInterfaceObject: true
            resolvable: false
          ) {
          id: ID!
          field: String
            @join__field(graph: A)
            @join__field(graph: C, requires: "newField")
          newField: String
            @join__field(external: true, graph: C)
            @join__field(graph: B)
        }
      `);
    });

    test.each([
      {
        description: "a field with arguments",
        priceField: "price(currency: String!): Int!",
        requires: 'price(currency: "EUR")',
      },
      {
        description: "a field without arguments",
        priceField: "price: Int!",
        requires: "price",
      },
    ])(
      "preserves @external on an @interfaceObject field ($description)",
      ({ priceField, requires }) => {
        const result = api.composeServices([
          {
            name: "shop",
            typeDefs: parse(/* GraphQL */ `
              extend schema
                @link(
                  url: "https://specs.apollo.dev/federation/v2.3"
                  import: ["@key", "@shareable"]
                )

              type Query {
                things: [Node!]!
              }

              interface Node @key(fields: "id") {
                id: ID!
                ${priceField}
              }

              type Cat implements Node @key(fields: "id") {
                id: ID!
                ${priceField} @shareable
                meow: String!
              }

              type Dog implements Node @key(fields: "id") {
                id: ID!
                ${priceField} @shareable
                bark: String!
              }
            `),
          },
          {
            name: "pricing",
            typeDefs: parse(/* GraphQL */ `
              extend schema
                @link(
                  url: "https://specs.apollo.dev/federation/v2.3"
                  import: ["@key", "@external", "@requires", "@interfaceObject"]
                )

              type Node @key(fields: "id") @interfaceObject {
                id: ID!
                ${priceField} @external
                eur: Int! @requires(fields: ${JSON.stringify(requires)})
              }
            `),
          },
        ]);

        assertCompositionSuccess(result);

        expect(result.supergraphSdl).toContainGraphQL(/* GraphQL */ `
          interface Node
            @join__type(graph: PRICING, key: "id", isInterfaceObject: true)
            @join__type(graph: SHOP, key: "id") {
            id: ID!
            ${priceField}
              @join__field(graph: PRICING, external: true)
              @join__field(graph: SHOP)
            eur: Int!
              @join__field(graph: PRICING, requires: ${JSON.stringify(requires)})
          }
        `);
      },
    );

    test("preserves @requires on a shared @interfaceObject field", () => {
      const result = api.composeServices([
        {
          name: "shop",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@shareable"]
              )

            type Query {
              things: [Node!]!
            }

            interface Node @key(fields: "id") {
              id: ID!
              factor: Int!
              price: Int!
            }

            type Cat implements Node @key(fields: "id") {
              id: ID!
              factor: Int!
              price: Int! @shareable
              meow: String!
            }
          `),
        },
        {
          name: "pricing",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: [
                  "@key"
                  "@external"
                  "@requires"
                  "@interfaceObject"
                  "@shareable"
                ]
              )

            type Node @key(fields: "id") @interfaceObject {
              id: ID!
              factor: Int! @external
              price: Int! @shareable @requires(fields: "factor")
            }
          `),
        },
      ]);

      assertCompositionSuccess(result);

      expect(result.supergraphSdl).toContainGraphQL(/* GraphQL */ `
        interface Node
          @join__type(graph: PRICING, key: "id", isInterfaceObject: true)
          @join__type(graph: SHOP, key: "id") {
          id: ID!
          factor: Int!
            @join__field(graph: PRICING, external: true)
            @join__field(graph: SHOP)
          price: Int!
            @join__field(graph: PRICING, requires: "factor")
            @join__field(graph: SHOP)
        }
      `);
    });

    test("preserves @provides on an @interfaceObject field", () => {
      const result = api.composeServices([
        {
          name: "shop",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )

            type Query {
              things: [Node!]!
            }

            interface Node @key(fields: "id") {
              id: ID!
            }

            type Cat implements Node @key(fields: "id") {
              id: ID!
            }
          `),
        },
        {
          name: "pricing",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@interfaceObject", "@provides", "@external"]
              )

            type Node @key(fields: "id") @interfaceObject {
              id: ID!
              review: Review! @provides(fields: "score")
            }

            type Review {
              score: Int! @external
            }
          `),
        },
        {
          name: "reviews",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@shareable"]
              )

            type Query {
              review: Review
            }

            type Review {
              score: Int! @shareable
            }
          `),
        },
      ]);

      assertCompositionSuccess(result);

      expect(result.supergraphSdl).toContainGraphQL(/* GraphQL */ `
        interface Node
          @join__type(graph: PRICING, key: "id", isInterfaceObject: true)
          @join__type(graph: SHOP, key: "id") {
          id: ID!
          review: Review! @join__field(graph: PRICING, provides: "score")
        }
      `);
    });

    test("preserves @external on a concrete entity field", () => {
      const priceRequirement = JSON.stringify('price(currency: "EUR")');
      const result = api.composeServices([
        {
          name: "shop",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )

            type Query {
              cat: Cat
            }

            type Cat @key(fields: "id") {
              id: ID!
              price(currency: String!): Int!
            }
          `),
        },
        {
          name: "pricing",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@external", "@requires"]
              )

            type Cat @key(fields: "id") {
              id: ID!
              price(currency: String!): Int! @external
              eur: Int! @requires(fields: ${priceRequirement})
            }
          `),
        },
      ]);

      assertCompositionSuccess(result);

      expect(result.supergraphSdl).toContainGraphQL(/* GraphQL */ `
        type Cat
          @join__type(graph: PRICING, key: "id")
          @join__type(graph: SHOP, key: "id") {
          id: ID!
          price(currency: String!): Int!
            @join__field(graph: PRICING, external: true)
            @join__field(graph: SHOP)
          eur: Int!
            @join__field(graph: PRICING, requires: ${priceRequirement})
        }
      `);
    });

    test("link directive does not have to import @interfaceObject in all subgraphs", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )

            type Query {
              hello: MyInterface
            }

            interface MyInterface @key(fields: "id") {
              id: ID!
              field: String
            }

            type MyType implements MyInterface @key(fields: "id") {
              id: ID!
              field: String
            }
          `),
        },
        {
          name: "b",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@interfaceObject"]
              )
            type Query {
              otherField: MyInterface
            }

            type MyInterface @key(fields: "id") @interfaceObject {
              id: ID!
              newField: String
            }
          `),
        },
      ]);
      assertCompositionSuccess(result);
    });

    test(`target interface must have @key directive on subgraph where it's defined`, () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@interfaceObject"]
              )

            type Query {
              hello: MyInterface
            }

            interface MyInterface @key(fields: "id") {
              id: ID!
              field: String
            }

            type MyType implements MyInterface @key(fields: "id") {
              id: ID!
              field: String
            }
          `),
        },
        {
          name: "b",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@interfaceObject"]
              )
            type Query {
              otherField: MyInterface
            }

            type MyInterface @key(fields: "id") @interfaceObject {
              id: ID!
              newField: String
            }
          `),
        },
      ]);

      assertCompositionSuccess(result);
    });

    // Subgraph A must define every entity type in your entire supergraph that implements MyInterface.
    // Certain other subgraphs can also define these entities, but Subgraph A must define all of them.
    // You can think of a subgraph that defines an entity interface as also owning every entity that implements that interface.
    // this case is really unclear.
    // documentation: https://www.apollographql.com/docs/federation/federated-types/interfaces/#usage-rules
    test(`subgraph where interface is defined must have all entity types which implement that interface defined `, () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@interfaceObject"]
              )

            type Query {
              hello: MyInterface
            }

            interface MyInterface @key(fields: "id") {
              id: ID!
              field: String
            }
          `),
        },
        {
          name: "b",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@interfaceObject"]
              )
            type Query {
              otherField: MyInterface
            }

            type MyInterface @key(fields: "id") @interfaceObject {
              id: ID!
              newField: String
            }

            type MyType implements MyInterface @key(fields: "id") {
              id: ID!
              field: String
            }
          `),
        },
      ]);

      assertCompositionFailure(result);

      expect(result.errors).toContainEqual(
        expect.objectContaining({
          message:
            "[b] Cannot implement non-interface type MyInterface (of type ObjectType)",
          extensions: expect.objectContaining({
            code: "INVALID_GRAPHQL",
          }),
        }),
      );
    });

    describe(`@interfaceObject definition`, () => {
      describe(`at least one other subgraph must define an interface type with @key directive which has the same name as the object type with @interfaceObject`, () => {
        test(`interface type is not present on any subgraph. Should fail`, () => {
          const result = api.composeServices([
            {
              name: "a",
              typeDefs: parse(/* GraphQL */ `
                extend schema
                  @link(
                    url: "https://specs.apollo.dev/federation/v2.3"
                    import: ["@key", "@interfaceObject"]
                  )

                type Query {
                  hello: String
                }
              `),
            },
            {
              name: "b",
              typeDefs: parse(/* GraphQL */ `
                extend schema
                  @link(
                    url: "https://specs.apollo.dev/federation/v2.3"
                    import: ["@key", "@interfaceObject"]
                  )
                type Query {
                  otherField: MyInterface
                }

                type MyInterface @key(fields: "id") @interfaceObject {
                  id: ID!
                  newField: String
                }
              `),
            },
          ]);

          assertCompositionFailure(result);

          expect(result.errors).toContainEqual(
            expect.objectContaining({
              message: `Type "MyInterface" is declared with @interfaceObject in all the subgraphs in which it is defined (it is defined in subgraph "b" but should be defined as an interface in at least one subgraph)`,
              extensions: expect.objectContaining({
                code: "INTERFACE_OBJECT_USAGE_ERROR",
              }),
            }),
          );
        });

        test(`interface type is not present on any subgraph, @interfaceObject in several subgraphs. Should fail`, () => {
          const result = api.composeServices([
            {
              name: "c",
              typeDefs: parse(/* GraphQL */ `
                extend schema
                  @link(
                    url: "https://specs.apollo.dev/federation/v2.3"
                    import: ["@key", "@interfaceObject"]
                  )

                type Query {
                  fromC: MyInterface
                }

                type MyInterface @key(fields: "id") @interfaceObject {
                  id: ID!
                }
              `),
            },
            {
              name: "a",
              typeDefs: parse(/* GraphQL */ `
                extend schema
                  @link(
                    url: "https://specs.apollo.dev/federation/v2.3"
                    import: ["@key", "@interfaceObject"]
                  )

                type Query {
                  fromA: MyInterface
                }

                type MyInterface @key(fields: "id") @interfaceObject {
                  id: ID!
                }
              `),
            },
            {
              name: "b",
              typeDefs: parse(/* GraphQL */ `
                extend schema
                  @link(
                    url: "https://specs.apollo.dev/federation/v2.3"
                    import: ["@key", "@interfaceObject"]
                  )

                type MyInterface @key(fields: "id") @interfaceObject {
                  id: ID!
                }
              `),
            },
          ]);

          assertCompositionFailure(result);

          expect(result.errors).toContainEqual(
            expect.objectContaining({
              message: `Type "MyInterface" is declared with @interfaceObject in all the subgraphs in which it is defined (it is defined in subgraphs "a", "b" and "c" but should be defined as an interface in at least one subgraph)`,
              extensions: expect.objectContaining({
                code: "INTERFACE_OBJECT_USAGE_ERROR",
              }),
            }),
          );
        });

        test(`interface type is present on other subgraph but doesn't have @key directive. Should fail`, () => {
          const result = api.composeServices([
            {
              name: "a",
              typeDefs: parse(/* GraphQL */ `
                extend schema
                  @link(
                    url: "https://specs.apollo.dev/federation/v2.3"
                    import: ["@key", "@interfaceObject"]
                  )

                type Query {
                  hello: MyInterface
                }

                interface MyInterface {
                  id: ID!
                  field: String
                }

                type SomeType implements MyInterface @key(fields: "id") {
                  id: ID!
                  field: String
                }
              `),
            },
            {
              name: "b",
              typeDefs: parse(/* GraphQL */ `
                extend schema
                  @link(
                    url: "https://specs.apollo.dev/federation/v2.3"
                    import: ["@key", "@interfaceObject"]
                  )
                type Query {
                  otherField: MyInterface
                }

                type MyInterface @interfaceObject {
                  id: ID!
                  newField: String
                }
              `),
            },
          ]);

          assertCompositionFailure(result);
          expect(result.errors).toContainEqual(
            expect.objectContaining({
              message:
                '[b] The @interfaceObject directive can only be applied to entity types but type "MyInterface" has no @key in this subgraph.',
              extensions: expect.objectContaining({
                code: "INTERFACE_OBJECT_USAGE_ERROR",
              }),
            }),
          );
        });

        test(`interface type is present on other subgraph with @key directive. Should succeed and add fields from interfaceObject`, () => {
          const result = api.composeServices([
            {
              name: "a",
              typeDefs: parse(/* GraphQL */ `
                extend schema
                  @link(
                    url: "https://specs.apollo.dev/federation/v2.3"
                    import: ["@key", "@interfaceObject"]
                  )

                type Query {
                  hello: MyInterface
                }

                interface MyInterface @key(fields: "id") {
                  id: ID!
                  field: String
                }

                type IimplementMyInterface implements MyInterface
                  @key(fields: "id") {
                  id: ID!
                  field: String
                }
              `),
            },
            {
              name: "b",
              typeDefs: parse(/* GraphQL */ `
                extend schema
                  @link(
                    url: "https://specs.apollo.dev/federation/v2.3"
                    import: ["@key", "@interfaceObject"]
                  )
                type Query {
                  otherField: MyInterface
                }

                type MyInterface @key(fields: "id") @interfaceObject {
                  id: ID!
                  hello: Int
                }
              `),
            },
          ]);

          assertCompositionSuccess(result);

          expect(result.supergraphSdl).toContainGraphQL(/* GraphQL */ `
            type IimplementMyInterface implements MyInterface
              @join__type(graph: A, key: "id")
              @join__implements(graph: A, interface: "MyInterface") {
              id: ID!
              field: String
              hello: Int @join__field
            }
          `);
          expect(result.supergraphSdl).toContainGraphQL(/* GraphQL */ `
            interface MyInterface
              @join__type(graph: A, key: "id")
              @join__type(graph: B, isInterfaceObject: true, key: "id") {
              id: ID!
              field: String @join__field(graph: A)
              hello: Int @join__field(graph: B)
            }
          `);
        });

        test("interface type is present on other subgraph with @key directive. Should succeed and add fields from a child of an interfaceObject", () => {
          const result = api.composeServices([
            {
              name: "a",
              typeDefs: parse(/* GraphQL */ `
                extend schema
                  @link(
                    url: "https://specs.apollo.dev/federation/v2.6"
                    import: ["@key", "@interfaceObject"]
                  )

                interface Media @key(fields: "id") {
                  id: ID!
                  title: String!
                }

                type Book implements Media @key(fields: "id") {
                  id: ID!
                  title: String!
                }
              `),
            },
            {
              name: "b",
              typeDefs: parse(/* GraphQL */ `
                extend schema
                  @link(
                    url: "https://specs.apollo.dev/federation/v2.6"
                    import: ["@key", "@interfaceObject"]
                  )

                type Media @key(fields: "id") @interfaceObject {
                  id: ID!
                  reviews: [Review!]!
                }

                type Review {
                  score: Int!
                }

                type Query {
                  topRatedMedia: [Media!]!
                }
              `),
            },
          ]);

          assertCompositionSuccess(result);
        });
      });

      describe(`fields contribution`, () => {
        test(`several subgraphs contribute fields to the same interface through interfaceObject. Should succeed`, () => {
          const result = api.composeServices([
            {
              name: "a",
              typeDefs: parse(/* GraphQL */ `
                extend schema
                  @link(
                    url: "https://specs.apollo.dev/federation/v2.3"
                    import: ["@key", "@interfaceObject"]
                  )

                type Query {
                  hello: MyInterface
                }

                interface MyInterface @key(fields: "id") {
                  id: ID!
                  field: String
                }

                type IimplementMyInterface implements MyInterface
                  @key(fields: "id") {
                  id: ID!
                  field: String
                }
              `),
            },
            {
              name: "b",
              typeDefs: parse(/* GraphQL */ `
                extend schema
                  @link(
                    url: "https://specs.apollo.dev/federation/v2.3"
                    import: ["@key", "@interfaceObject"]
                  )
                type Query {
                  otherField: MyInterface
                }

                type MyInterface @key(fields: "id") @interfaceObject {
                  id: ID!
                  hello: Int
                }
              `),
            },
            {
              name: "c",
              typeDefs: parse(/* GraphQL */ `
                extend schema
                  @link(
                    url: "https://specs.apollo.dev/federation/v2.3"
                    import: ["@key", "@interfaceObject"]
                  )
                type Query {
                  someNewField: MyInterface
                }

                type MyInterface @key(fields: "id") @interfaceObject {
                  id: ID!
                  hello2: Int
                }
              `),
            },
          ]);

          assertCompositionSuccess(result);

          expect(result.supergraphSdl).toContainGraphQL(/* GraphQL */ `
            type IimplementMyInterface implements MyInterface
              @join__type(graph: A, key: "id")
              @join__implements(graph: A, interface: "MyInterface") {
              id: ID!
              field: String
              hello: Int @join__field
              hello2: Int @join__field
            }
          `);
          expect(result.supergraphSdl).toContainGraphQL(/* GraphQL */ `
            interface MyInterface
              @join__type(graph: A, key: "id")
              @join__type(graph: B, isInterfaceObject: true, key: "id")
              @join__type(graph: C, isInterfaceObject: true, key: "id") {
              id: ID!
              field: String @join__field(graph: A)
              hello: Int @join__field(graph: B)
              hello2: Int @join__field(graph: C)
            }
          `);
        });

        test.skip(`interfaceObject tries to contribute field with conflicting type. Should Fail`, () => {});
        test.skip(`several interfaces and several interface objects. Should succeed`, () => {});
      });
    });

    test("satisfiability with @interfaceObject", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: parse(/* GraphQL */ `
            type Query {
              book: Book!
            }

            interface Media @key(fields: "id") {
              id: ID!
            }

            type Book implements Media @key(fields: "id") {
              id: ID!
              isbn: String!
            }

            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
          `),
        },
        {
          name: "b",
          typeDefs: parse(/* GraphQL */ `
            type Media @key(fields: "id") @interfaceObject {
              id: ID!
            }

            type Query {
              topRatedMedia: [Media!]!
            }

            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@interfaceObject"]
              )
          `),
        },
        {
          name: "c",
          typeDefs: parse(/* GraphQL */ `
            type Query {
              cBook: Book
            }

            type Book @key(fields: "id") {
              id: ID!
            }

            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key"]
              )
          `),
        },
      ]);

      // console.log(api.library, result.errors);
      expect(result.errors).toBe(undefined);
    });

    test("non-entity implementations can reach @interfaceObject fields through its key", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@shareable", "@interfaceObject"]
              )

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
          `),
        },
        {
          name: "b",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@shareable", "@interfaceObject"]
              )

            type Item @interfaceObject @key(fields: "skuId") @shareable {
              skuId: ID!
              product: Product
            }

            type Product {
              id: ID!
              name: String
            }
          `),
        },
      ]);

      assertCompositionSuccess(result);
    });

    test("non-entity implementations cannot reach @interfaceObject fields when the key fields are not resolvable", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@shareable", "@interfaceObject"]
              )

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
          `),
        },
        {
          name: "b",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@shareable", "@interfaceObject"]
              )

            type Item @interfaceObject @key(fields: "upc") @shareable {
              upc: ID!
              product: Product
            }

            type Product {
              id: ID!
              name: String
            }
          `),
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          extensions: expect.objectContaining({
            code: "SATISFIABILITY_ERROR",
          }),
        }),
      );
    });

    test("non-entity implementations with recursive types and many @interfaceObject subgraphs", () => {
      const interfaceObjectSubgraphs = Array.from({ length: 20 }, (_, i) => ({
        name: `s${i}`,
        typeDefs: parse(/* GraphQL */ `
          extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@shareable", "@interfaceObject"]
              )

          type Item @interfaceObject @key(fields: "skuId") {
            skuId: ID!
            f${i}: Meta${i}
          }

          type Meta${i} {
            child: Meta${i}
            name: String
          }
        `),
      }));

      const result = api.composeServices([
        {
          name: "a",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@shareable", "@interfaceObject"]
              )

            type Query {
              items: [Item]
              cart: Cart
            }

            type Cart {
              items: [Item]
              cart: Cart
            }

            interface Item {
              skuId: ID!
              next: Item
              cart: Cart
            }

            type DigitalItem implements Item {
              skuId: ID! @shareable
              next: Item
              cart: Cart
              self: DigitalItem
            }

            type PhysicalItem implements Item {
              skuId: ID! @shareable
              next: Item
              cart: Cart
              other: DigitalItem
            }
          `),
        },
        ...interfaceObjectSubgraphs,
      ]);

      assertCompositionSuccess(result);
    });

    test("@external fields of @interfaceObject are not resolvable locally when satisfying @requires", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: [
                  "@key"
                  "@shareable"
                  "@interfaceObject"
                  "@external"
                  "@requires"
                ]
              )

            type Query {
              items: [Item]
            }

            interface Item {
              id: ID!
              weight: Int
            }

            type Book implements Item {
              id: ID! @shareable
              weight: Int
            }
          `),
        },
        {
          name: "b",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: [
                  "@key"
                  "@shareable"
                  "@interfaceObject"
                  "@external"
                  "@requires"
                ]
              )

            type Item @interfaceObject @key(fields: "id") @shareable {
              id: ID!
              weight: Int @external
              shipping: Int @requires(fields: "weight")
            }
          `),
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          message: expect.stringContaining(
            'cannot satisfy @require conditions on field "Item.shipping"',
          ),
          extensions: expect.objectContaining({
            code: "SATISFIABILITY_ERROR",
          }),
        }),
      );
    });

    test("non-shareable implementation field resolved by @interfaceObject key field fails with INVALID_FIELD_SHARING", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@shareable", "@interfaceObject"]
              )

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
              skuId: ID!
              download: Boolean
            }
          `),
        },
        {
          name: "b",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@shareable", "@interfaceObject"]
              )

            type Item @interfaceObject @key(fields: "skuId") {
              skuId: ID!
              product: String
            }
          `),
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          message: expect.stringContaining(
            'Non-shareable field "DigitalItem.skuId" is resolved from multiple subgraphs: it is resolved from subgraphs "a" and "b" (through @interfaceObject field "Item.skuId") and defined as non-shareable in subgraph "a"',
          ),
          extensions: expect.objectContaining({
            code: "INVALID_FIELD_SHARING",
          }),
        }),
      );
    });

    test("non-shareable implementation field resolved by @interfaceObject via @provides fails with INVALID_FIELD_SHARING", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@interfaceObject"]
              )

            type Query {
              items: [Item]
            }

            interface Item @key(fields: "id") {
              id: ID!
              name: String
            }

            type DigitalItem implements Item @key(fields: "id") {
              id: ID!
              name: String
            }
          `),
        },
        {
          name: "b",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@interfaceObject", "@provides", "@external"]
              )

            # Query is intentionally defined before Item
            type Query {
              featuredItem: Item @provides(fields: "name")
            }

            type Item @interfaceObject @key(fields: "id") {
              id: ID!
              name: String @external
              price: Int
            }
          `),
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          message: expect.stringContaining(
            'Non-shareable field "DigitalItem.name" is resolved from multiple subgraphs: it is resolved from subgraphs "a" and "b" (through @interfaceObject field "Item.name") and defined as non-shareable in subgraph "a"',
          ),
          extensions: expect.objectContaining({
            code: "INVALID_FIELD_SHARING",
          }),
        }),
      );
    });

    test("@override on @interfaceObject field is not supported", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@interfaceObject"]
              )

            type Query {
              items: [Item]
            }

            interface Item @key(fields: "id") {
              id: ID!
            }

            type Book implements Item @key(fields: "id") {
              id: ID!
            }
          `),
        },
        {
          name: "b",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@interfaceObject", "@override"]
              )

            type Item @interfaceObject @key(fields: "id") {
              id: ID!
              name: String @override(from: "a")
            }
          `),
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toEqual([
        expect.objectContaining({
          message: expect.stringContaining(
            '@override is not yet supported on fields of @interfaceObject types: cannot be used on field "Item.name" on subgraph "b".',
          ),
          extensions: expect.objectContaining({
            code: "OVERRIDE_COLLISION_WITH_ANOTHER_DIRECTIVE",
          }),
        }),
      ]);
    });

    test("interface @key in subgraphs missing implementation types fails even when @interfaceObject is used", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@interfaceObject"]
              )

            type Query {
              items: [Item]
            }

            interface Item @key(fields: "id") {
              id: ID!
            }

            type Book implements Item @key(fields: "id") {
              id: ID!
            }
          `),
        },
        {
          name: "c",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@interfaceObject"]
              )

            interface Item @key(fields: "id") {
              id: ID!
            }

            type Movie implements Item @key(fields: "id") {
              id: ID!
            }
          `),
        },
        {
          name: "b",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@interfaceObject"]
              )

            type Item @interfaceObject @key(fields: "id") {
              id: ID!
              name: String
            }
          `),
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toEqual([
        expect.objectContaining({
          message: expect.stringContaining(
            `[a] Interface type "Item" has a resolvable key (@key(fields: "id")) in subgraph "a" but that subgraph is missing some of the supergraph implementation types of "Item". Subgraph "a" should define type "Movie" (and have it implement "Item").`,
          ),
          extensions: expect.objectContaining({
            code: "INTERFACE_KEY_MISSING_IMPLEMENTATION_TYPE",
          }),
        }),
        expect.objectContaining({
          message: expect.stringContaining(
            `[c] Interface type "Item" has a resolvable key (@key(fields: "id")) in subgraph "c" but that subgraph is missing some of the supergraph implementation types of "Item". Subgraph "c" should define type "Book" (and have it implement "Item").`,
          ),
          extensions: expect.objectContaining({
            code: "INTERFACE_KEY_MISSING_IMPLEMENTATION_TYPE",
          }),
        }),
      ]);
    });

    test("@shareable field shared by multiple @interfaceObject subgraphs", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@interfaceObject", "@shareable"]
              )

            type Query {
              items: [Item]
            }

            interface Item @key(fields: "id") {
              id: ID!
            }

            type Book implements Item @key(fields: "id") {
              id: ID!
            }
          `),
        },
        {
          name: "b",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@interfaceObject", "@shareable"]
              )

            type Item @interfaceObject @key(fields: "id") {
              id: ID!
              name: String @shareable
            }
          `),
        },
        {
          name: "c",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@interfaceObject", "@shareable"]
              )

            type Item @interfaceObject @key(fields: "id") {
              id: ID!
              name: String @shareable
            }
          `),
        },
      ]);

      assertCompositionSuccess(result);
    });

    test("@interfaceObject type marked @shareable in multiple subgraphs", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@interfaceObject", "@shareable"]
              )

            type Query {
              items: [Item]
            }

            interface Item @key(fields: "id") {
              id: ID!
            }

            type Book implements Item @key(fields: "id") {
              id: ID!
            }
          `),
        },
        {
          name: "b",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@interfaceObject", "@shareable"]
              )

            type Item @interfaceObject @key(fields: "id") @shareable {
              id: ID!
              name: String
            }
          `),
        },
        {
          name: "c",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@interfaceObject", "@shareable"]
              )

            type Item @interfaceObject @key(fields: "id") @shareable {
              id: ID!
              name: String
            }
          `),
        },
      ]);

      assertCompositionSuccess(result);
    });

    test("@interfaceObject field must be implemented by interfaces implementing the interface", () => {
      const result = api.composeServices([
        {
          name: "a",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@interfaceObject"]
              )

            type Query {
              nodes: [Node]
            }

            interface Node @key(fields: "id") {
              id: ID!
            }

            interface Item implements Node {
              id: ID!
            }

            type Book implements Node & Item @key(fields: "id") {
              id: ID!
            }
          `),
        },
        {
          name: "b",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@key", "@interfaceObject"]
              )

            type Node @interfaceObject @key(fields: "id") {
              id: ID!
              createdAt: String
            }
          `),
        },
      ]);

      assertCompositionFailure(result);
      expect(result.errors).toEqual([
        expect.objectContaining({
          // Apollo prints an empty list of subgraphs after "is declared in", so we only match the rest of the message
          message: expect.stringContaining(
            'but type "Item", which implements "Node" only in subgraph "a" does not have field "createdAt".',
          ),
          extensions: expect.objectContaining({
            code: "INTERFACE_FIELD_NO_IMPLEM",
          }),
        }),
      ]);
    });

    describe("@interfaceObject alongside Federation 1 subgraphs", () => {
      test("@interfaceObject composes when a Federation 1 subgraph does not define the interface", () => {
        const result = api.composeServices([
          {
            name: "fed1",
            typeDefs: parse(/* GraphQL */ `
              type Query {
                users: [User]
              }

              type User @key(fields: "id") {
                id: ID!
                name: String
              }
            `),
          },
          {
            name: "iface",
            typeDefs: parse(/* GraphQL */ `
              extend schema
                @link(
                  url: "https://specs.apollo.dev/federation/v2.3"
                  import: ["@key"]
                )

              type Query {
                items: [Item]
              }

              interface Item @key(fields: "id") {
                id: ID!
              }

              type Book implements Item @key(fields: "id") {
                id: ID!
              }
            `),
          },
          {
            name: "fed2",
            typeDefs: parse(/* GraphQL */ `
              extend schema
                @link(
                  url: "https://specs.apollo.dev/federation/v2.3"
                  import: ["@key", "@interfaceObject"]
                )

              type Item @key(fields: "id") @interfaceObject {
                id: ID!
                name: String
              }
            `),
          },
        ]);

        assertCompositionSuccess(result);

        expect(result.publicSdl).toContainGraphQL(/* GraphQL */ `
          interface Item {
            id: ID!
            name: String
          }
        `);
        expect(result.publicSdl).toContainGraphQL(/* GraphQL */ `
          type Book implements Item {
            id: ID!
            name: String
          }
        `);
        expect(result.publicSdl).toContainGraphQL(/* GraphQL */ `
          type User {
            id: ID!
            name: String
          }
        `);
      });

      test("@interfaceObject composes when a Federation 1 subgraph defines the interface without @key", () => {
        const result = api.composeServices([
          {
            name: "fed1",
            typeDefs: parse(/* GraphQL */ `
              type Query {
                node: Item
              }

              interface Item {
                id: ID!
              }

              type Book implements Item {
                id: ID!
              }
            `),
          },
          {
            name: "iface",
            typeDefs: parse(/* GraphQL */ `
              extend schema
                @link(
                  url: "https://specs.apollo.dev/federation/v2.3"
                  import: ["@key"]
                )

              type Query {
                items: [Item]
              }

              interface Item @key(fields: "id") {
                id: ID!
              }

              type Book implements Item @key(fields: "id") {
                id: ID!
              }
            `),
          },
          {
            name: "fed2",
            typeDefs: parse(/* GraphQL */ `
              extend schema
                @link(
                  url: "https://specs.apollo.dev/federation/v2.3"
                  import: ["@key", "@interfaceObject"]
                )

              type Item @key(fields: "id") @interfaceObject {
                id: ID!
                name: String
              }
            `),
          },
        ]);

        assertCompositionSuccess(result);
      });

      test("@interfaceObject composes when a Federation 1 subgraph has @key on a different interface", () => {
        const result = api.composeServices([
          {
            name: "fed1",
            typeDefs: parse(/* GraphQL */ `
              type Query {
                nodes: [Node]
              }

              interface Node @key(fields: "id") {
                id: ID!
              }

              type Thing implements Node @key(fields: "id") {
                id: ID!
              }
            `),
          },
          {
            name: "iface",
            typeDefs: parse(/* GraphQL */ `
              extend schema
                @link(
                  url: "https://specs.apollo.dev/federation/v2.3"
                  import: ["@key"]
                )

              type Query {
                items: [Item]
              }

              interface Item @key(fields: "id") {
                id: ID!
              }

              type Book implements Item @key(fields: "id") {
                id: ID!
              }
            `),
          },
          {
            name: "fed2",
            typeDefs: parse(/* GraphQL */ `
              extend schema
                @link(
                  url: "https://specs.apollo.dev/federation/v2.3"
                  import: ["@key", "@interfaceObject"]
                )

              type Item @key(fields: "id") @interfaceObject {
                id: ID!
                name: String
              }
            `),
          },
        ]);

        assertCompositionSuccess(result);
      });

      test("@interfaceObject fails when a Federation 1 subgraph defines @key on the interface with the same name", () => {
        const result = api.composeServices([
          {
            name: "fed1",
            typeDefs: parse(/* GraphQL */ `
              type Query {
                items: [Item]
              }

              interface Item @key(fields: "id") {
                id: ID!
              }

              type Book implements Item @key(fields: "id") {
                id: ID!
              }
            `),
          },
          {
            name: "fed2",
            typeDefs: parse(/* GraphQL */ `
              extend schema
                @link(
                  url: "https://specs.apollo.dev/federation/v2.3"
                  import: ["@key", "@interfaceObject"]
                )

              type Item @key(fields: "id") @interfaceObject {
                id: ID!
                name: String
              }
            `),
          },
        ]);

        assertCompositionFailure(result);
        expect(result.errors).toEqual([
          expect.objectContaining({
            message:
              'The @interfaceObject directive is used on type "Item" in subgraph "fed2", which requires other subgraphs to resolve its type name via an interface @key. However, @key on an interface in a federation 1 subgraph does not mean it can fulfill the __typename-resolution requirement that @interfaceObject depends on. For subgraph "fed1", either upgrade them to federation 2 subgraphs or remove @key from the type.',
            extensions: expect.objectContaining({
              code: "INTERFACE_OBJECT_USAGE_ERROR",
            }),
          }),
        ]);
      });

      test("@interfaceObject fails when a Federation 1 subgraph defines @key on the interface even if a Federation 2 subgraph does too", () => {
        const result = api.composeServices([
          {
            name: "fed1",
            typeDefs: parse(/* GraphQL */ `
              type Query {
                items: [Item]
              }

              interface Item @key(fields: "id") {
                id: ID!
              }

              type Book implements Item @key(fields: "id") {
                id: ID!
              }
            `),
          },
          {
            name: "iface",
            typeDefs: parse(/* GraphQL */ `
              extend schema
                @link(
                  url: "https://specs.apollo.dev/federation/v2.3"
                  import: ["@key"]
                )

              interface Item @key(fields: "id") {
                id: ID!
              }

              type Book implements Item @key(fields: "id") {
                id: ID!
              }
            `),
          },
          {
            name: "fed2",
            typeDefs: parse(/* GraphQL */ `
              extend schema
                @link(
                  url: "https://specs.apollo.dev/federation/v2.3"
                  import: ["@key", "@interfaceObject"]
                )

              type Item @key(fields: "id") @interfaceObject {
                id: ID!
                name: String
              }
            `),
          },
        ]);

        assertCompositionFailure(result);
        expect(result.errors).toEqual([
          expect.objectContaining({
            message:
              'The @interfaceObject directive is used on type "Item" in subgraph "fed2", which requires other subgraphs to resolve its type name via an interface @key. However, @key on an interface in a federation 1 subgraph does not mean it can fulfill the __typename-resolution requirement that @interfaceObject depends on. For subgraph "fed1", either upgrade them to federation 2 subgraphs or remove @key from the type.',
            extensions: expect.objectContaining({
              code: "INTERFACE_OBJECT_USAGE_ERROR",
            }),
          }),
        ]);
      });

      test("@interfaceObject fails once, listing every Federation 1 subgraph with @key on the interface", () => {
        const result = api.composeServices([
          {
            name: "fed1a",
            typeDefs: parse(/* GraphQL */ `
              type Query {
                items: [Item]
              }

              interface Item @key(fields: "id") {
                id: ID!
              }

              type Book implements Item @key(fields: "id") {
                id: ID!
              }
            `),
          },
          {
            name: "fed1b",
            typeDefs: parse(/* GraphQL */ `
              type Query {
                moreItems: [Item]
              }

              interface Item @key(fields: "id") {
                id: ID!
              }

              type Book implements Item @key(fields: "id") {
                id: ID!
              }
            `),
          },
          {
            name: "fed2",
            typeDefs: parse(/* GraphQL */ `
              extend schema
                @link(
                  url: "https://specs.apollo.dev/federation/v2.3"
                  import: ["@key", "@interfaceObject"]
                )

              type Item @key(fields: "id") @interfaceObject {
                id: ID!
                name: String
              }
            `),
          },
        ]);

        assertCompositionFailure(result);
        expect(result.errors).toEqual([
          expect.objectContaining({
            message:
              'The @interfaceObject directive is used on type "Item" in subgraph "fed2", which requires other subgraphs to resolve its type name via an interface @key. However, @key on an interface in a federation 1 subgraph does not mean it can fulfill the __typename-resolution requirement that @interfaceObject depends on. For subgraphs "fed1a" and "fed1b", either upgrade them to federation 2 subgraphs or remove @key from the type.',
            extensions: expect.objectContaining({
              code: "INTERFACE_OBJECT_USAGE_ERROR",
            }),
          }),
        ]);
      });

      test("@interfaceObject fails once, listing every subgraph that uses @interfaceObject on the type", () => {
        const result = api.composeServices([
          {
            name: "fed1",
            typeDefs: parse(/* GraphQL */ `
              type Query {
                items: [Item]
              }

              interface Item @key(fields: "id") {
                id: ID!
              }

              type Book implements Item @key(fields: "id") {
                id: ID!
              }
            `),
          },
          {
            name: "zeta",
            typeDefs: parse(/* GraphQL */ `
              extend schema
                @link(
                  url: "https://specs.apollo.dev/federation/v2.3"
                  import: ["@key", "@interfaceObject"]
                )

              type Item @key(fields: "id") @interfaceObject {
                id: ID!
                x: String
              }
            `),
          },
          {
            name: "alpha",
            typeDefs: parse(/* GraphQL */ `
              extend schema
                @link(
                  url: "https://specs.apollo.dev/federation/v2.3"
                  import: ["@key", "@interfaceObject"]
                )

              type Item @key(fields: "id") @interfaceObject {
                id: ID!
                y: String
              }
            `),
          },
        ]);

        assertCompositionFailure(result);
        expect(result.errors).toEqual([
          expect.objectContaining({
            message:
              'The @interfaceObject directive is used on type "Item" in subgraphs "alpha" and "zeta", which requires other subgraphs to resolve its type name via an interface @key. However, @key on an interface in a federation 1 subgraph does not mean it can fulfill the __typename-resolution requirement that @interfaceObject depends on. For subgraph "fed1", either upgrade them to federation 2 subgraphs or remove @key from the type.',
            extensions: expect.objectContaining({
              code: "INTERFACE_OBJECT_USAGE_ERROR",
            }),
          }),
        ]);
      });

      test("only the conflicting @interfaceObject type is reported when a subgraph has several @interfaceObject types", () => {
        const result = api.composeServices([
          {
            name: "fed1",
            typeDefs: parse(/* GraphQL */ `
              type Query {
                items: [Item]
              }

              interface Item @key(fields: "id") {
                id: ID!
              }

              type Book implements Item @key(fields: "id") {
                id: ID!
              }
            `),
          },
          {
            name: "iface",
            typeDefs: parse(/* GraphQL */ `
              extend schema
                @link(
                  url: "https://specs.apollo.dev/federation/v2.3"
                  import: ["@key"]
                )

              type Query {
                nodes: [Node]
              }

              interface Node @key(fields: "id") {
                id: ID!
              }

              type Thing implements Node @key(fields: "id") {
                id: ID!
              }
            `),
          },
          {
            name: "fed2",
            typeDefs: parse(/* GraphQL */ `
              extend schema
                @link(
                  url: "https://specs.apollo.dev/federation/v2.3"
                  import: ["@key", "@interfaceObject"]
                )

              type Item @key(fields: "id") @interfaceObject {
                id: ID!
                name: String
              }

              type Node @key(fields: "id") @interfaceObject {
                id: ID!
                label: String
              }
            `),
          },
        ]);

        assertCompositionFailure(result);
        expect(result.errors).toEqual([
          expect.objectContaining({
            message:
              'The @interfaceObject directive is used on type "Item" in subgraph "fed2", which requires other subgraphs to resolve its type name via an interface @key. However, @key on an interface in a federation 1 subgraph does not mean it can fulfill the __typename-resolution requirement that @interfaceObject depends on. For subgraph "fed1", either upgrade them to federation 2 subgraphs or remove @key from the type.',
            extensions: expect.objectContaining({
              code: "INTERFACE_OBJECT_USAGE_ERROR",
            }),
          }),
        ]);
      });
    });
  });
});
