import { describe, test, expect } from "vitest";
import { composeSchemaContract } from "../../src/contracts/schema-contract.js";
import { parse } from "graphql";
import { CompositionSuccess } from "../../src/compose.js";

describe("composeSchemaContract", () => {
  test("can compose a schema contract", () => {
    const result = composeSchemaContract(
      [
        {
          name: "a",
          typeDefs: parse(/* GraphQL */ `
            type Query {
              a: String @tag(name: "a")
            }
          `),
        },
        {
          name: "b",
          typeDefs: parse(/* GraphQL */ `
            type Query {
              b: String @tag(name: "b")
            }
          `),
        },
      ],
      {
        include: new Set("a"),
        exclude: new Set(),
      },
      true,
    );

    expect(result.errors).toEqual(undefined);
    expect(result.supergraphSdl).toMatchInlineSnapshot(`
      "schema @link(url: "https://specs.apollo.dev/link/v1.0") @link(url: "https://specs.apollo.dev/join/v0.3", for: EXECUTION) @link(url: "https://specs.apollo.dev/inaccessible/v0.2", for: SECURITY) {
        query: Query
      }

      directive @join__enumValue(graph: join__Graph!) repeatable on ENUM_VALUE

      directive @join__graph(name: String!, url: String!) on ENUM_VALUE

      directive @join__field(
        graph: join__Graph
        requires: join__FieldSet
        provides: join__FieldSet
        type: String
        external: Boolean
        override: String
        usedOverridden: Boolean
      ) repeatable on FIELD_DEFINITION | INPUT_FIELD_DEFINITION

      directive @join__implements(graph: join__Graph!, interface: String!) repeatable on OBJECT | INTERFACE

      directive @join__type(
        graph: join__Graph!
        key: join__FieldSet
        extension: Boolean! = false
        resolvable: Boolean! = true
        isInterfaceObject: Boolean! = false
      ) repeatable on OBJECT | INTERFACE | UNION | ENUM | INPUT_OBJECT | SCALAR

      directive @join__unionMember(graph: join__Graph!, member: String!) repeatable on UNION

      scalar join__FieldSet

      directive @link(url: String, as: String, for: link__Purpose, import: [link__Import]) repeatable on SCHEMA

      scalar link__Import

      enum link__Purpose {
        """
        \`SECURITY\` features provide metadata necessary to securely resolve fields.
        """
        SECURITY
        """
        \`EXECUTION\` features provide metadata necessary for operation execution.
        """
        EXECUTION
      }

      directive @inaccessible on FIELD_DEFINITION | OBJECT | INTERFACE | UNION | ENUM | ENUM_VALUE | SCALAR | INPUT_OBJECT | INPUT_FIELD_DEFINITION | ARGUMENT_DEFINITION

      enum join__Graph {
        A @join__graph(name: "a", url: "")
        B @join__graph(name: "b", url: "")
      }

      type Query @join__type(graph: A) @join__type(graph: B) {
        a: String @join__field(graph: A)
        b: String @join__field(graph: B) @inaccessible
      }"
    `);
    expect((result as CompositionSuccess).publicSdl).toMatchInlineSnapshot(`
      "type Query {
        a: String
      }"
    `);
  });

  test("excludes an unquoted tag name, as composition accepts it", () => {
    const result = composeSchemaContract(
      [
        {
          name: "products",
          url: "https://products.example.com/graphql",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.5"
                import: ["@key", "@tag"]
              )

            type Product @key(fields: "id") {
              id: ID!
              name: String
              secret: String @tag(name: internal)
            }

            type Query {
              product: Product
            }
          `),
        },
      ],
      {
        include: new Set(),
        exclude: new Set(["internal"]),
      },
      true,
    );

    expect(result.errors).toEqual(undefined);
    expect((result as CompositionSuccess).publicSdl).toContain("name: String");
    expect((result as CompositionSuccess).publicSdl).not.toContain("secret");
  });

  test("keeps types referenced by composed directives when removing unreachable types", () => {
    const result = composeSchemaContract(
      [
        {
          name: "products",
          url: "https://products.example.com/graphql",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.5"
                import: ["@key", "@tag", "@composeDirective"]
              )
              @link(url: "https://myspecs.dev/meta/v1.0", import: ["@meta"])
              @composeDirective(name: "@meta")

            directive @meta(options: MetaOptions) repeatable on FIELD_DEFINITION

            scalar MetaOptions

            type Product @key(fields: "id") {
              id: ID!
              name: String @meta(options: {}) @tag(name: "internal")
              secret: String @tag(name: "internal")
            }

            type Query {
              product: Product
            }
          `),
        },
      ],
      {
        include: new Set(),
        exclude: new Set(["internal"]),
      },
      true,
    );

    expect(result.errors).toEqual(undefined);
    expect((result as CompositionSuccess).publicSdl).toContain(
      "directive @meta(options: MetaOptions) repeatable on FIELD_DEFINITION",
    );
    expect((result as CompositionSuccess).publicSdl).toContain(
      "scalar MetaOptions",
    );
  });

  test("contract: mutation type is not part of the public schema if all fields are excluded", () => {
    const sdl = /* GraphQL */ `
      schema
        @link(
          url: "https://specs.apollo.dev/federation/v2.3"
          import: ["@tag"]
        ) {
        query: Query
        mutation: Mutation
      }

      type Query {
        field1: String!
      }

      type Mutation {
        field1: ID! @tag(name: "exclude")
      }
    `;

    const sdl2 = /* GraphQL */ `
      schema
        @link(
          url: "https://specs.apollo.dev/federation/v2.3"
          import: ["@tag"]
        ) {
        query: Query
        mutation: Mutation
      }

      type Query {
        field2: String!
      }

      type Mutation {
        field2: ID! @tag(name: "exclude")
      }
    `;

    const result = composeSchemaContract(
      [
        {
          url: "https://lol.de",
          typeDefs: parse(sdl),
          name: "FOO_GRAPHQL",
        },
        {
          typeDefs: parse(sdl2),
          name: "FOO2_GRAPHQL",
          url: "https://trolol.de",
        },
      ],
      {
        include: new Set(),
        exclude: new Set(["exclude"]),
      },
      true,
    );

    expect(result.errors).toEqual(undefined);
    expect((result as CompositionSuccess).publicSdl).toMatchInlineSnapshot(`
      "type Query {
        field1: String!
        field2: String!
      }"
    `);
    expect(result.supergraphSdl).toMatchInlineSnapshot(`
      "schema @link(url: "https://specs.apollo.dev/link/v1.0") @link(url: "https://specs.apollo.dev/join/v0.3", for: EXECUTION) @link(url: "https://specs.apollo.dev/inaccessible/v0.2", for: SECURITY) {
        query: Query
        mutation: Mutation
      }

      directive @join__enumValue(graph: join__Graph!) repeatable on ENUM_VALUE

      directive @join__graph(name: String!, url: String!) on ENUM_VALUE

      directive @join__field(
        graph: join__Graph
        requires: join__FieldSet
        provides: join__FieldSet
        type: String
        external: Boolean
        override: String
        usedOverridden: Boolean
      ) repeatable on FIELD_DEFINITION | INPUT_FIELD_DEFINITION

      directive @join__implements(graph: join__Graph!, interface: String!) repeatable on OBJECT | INTERFACE

      directive @join__type(
        graph: join__Graph!
        key: join__FieldSet
        extension: Boolean! = false
        resolvable: Boolean! = true
        isInterfaceObject: Boolean! = false
      ) repeatable on OBJECT | INTERFACE | UNION | ENUM | INPUT_OBJECT | SCALAR

      directive @join__unionMember(graph: join__Graph!, member: String!) repeatable on UNION

      scalar join__FieldSet

      directive @link(url: String, as: String, for: link__Purpose, import: [link__Import]) repeatable on SCHEMA

      scalar link__Import

      enum link__Purpose {
        """
        \`SECURITY\` features provide metadata necessary to securely resolve fields.
        """
        SECURITY
        """
        \`EXECUTION\` features provide metadata necessary for operation execution.
        """
        EXECUTION
      }

      directive @inaccessible on FIELD_DEFINITION | OBJECT | INTERFACE | UNION | ENUM | ENUM_VALUE | SCALAR | INPUT_OBJECT | INPUT_FIELD_DEFINITION | ARGUMENT_DEFINITION

      enum join__Graph {
        FOO_GRAPHQL @join__graph(name: "FOO_GRAPHQL", url: "https://lol.de")
        FOO2_GRAPHQL @join__graph(name: "FOO2_GRAPHQL", url: "https://trolol.de")
      }

      type Query @join__type(graph: FOO_GRAPHQL) @join__type(graph: FOO2_GRAPHQL) {
        field1: String! @join__field(graph: FOO_GRAPHQL)
        field2: String! @join__field(graph: FOO2_GRAPHQL)
      }

      type Mutation @join__type(graph: FOO_GRAPHQL) @join__type(graph: FOO2_GRAPHQL) @inaccessible {
        field1: ID! @join__field(graph: FOO_GRAPHQL) @inaccessible
        field2: ID! @join__field(graph: FOO2_GRAPHQL) @inaccessible
      }"
    `);
  });

  test("contract: mutation type is part of the public schema if not all fields are excluded", () => {
    const sdl = /* GraphQL */ `
      schema
        @link(
          url: "https://specs.apollo.dev/federation/v2.3"
          import: ["@tag"]
        ) {
        query: Query
        mutation: Mutation
      }

      type Query {
        field1: String!
      }

      type Mutation {
        field1: ID! @tag(name: "exclude")
      }
    `;

    const sdl2 = /* GraphQL */ `
      schema
        @link(
          url: "https://specs.apollo.dev/federation/v2.3"
          import: ["@tag"]
        ) {
        query: Query
        mutation: Mutation
      }

      type Query {
        field2: String!
      }

      type Mutation {
        field2: ID!
      }
    `;

    const result = composeSchemaContract(
      [
        {
          typeDefs: parse(sdl),
          name: "FOO_GRAPHQL",
          url: "https://lol.de",
        },
        {
          typeDefs: parse(sdl2),
          name: "FOO2_GRAPHQL",
          url: "https://trolol.de",
        },
      ],
      {
        include: new Set(),
        exclude: new Set(["exclude"]),
      },
      true,
    );

    expect(result.errors).toEqual(undefined);
    expect((result as CompositionSuccess).publicSdl).toMatchInlineSnapshot(`
      "type Query {
        field1: String!
        field2: String!
      }

      type Mutation {
        field2: ID!
      }"
    `);
    expect((result as CompositionSuccess).supergraphSdl).toMatchInlineSnapshot(`
      "schema @link(url: "https://specs.apollo.dev/link/v1.0") @link(url: "https://specs.apollo.dev/join/v0.3", for: EXECUTION) @link(url: "https://specs.apollo.dev/inaccessible/v0.2", for: SECURITY) {
        query: Query
        mutation: Mutation
      }

      directive @join__enumValue(graph: join__Graph!) repeatable on ENUM_VALUE

      directive @join__graph(name: String!, url: String!) on ENUM_VALUE

      directive @join__field(
        graph: join__Graph
        requires: join__FieldSet
        provides: join__FieldSet
        type: String
        external: Boolean
        override: String
        usedOverridden: Boolean
      ) repeatable on FIELD_DEFINITION | INPUT_FIELD_DEFINITION

      directive @join__implements(graph: join__Graph!, interface: String!) repeatable on OBJECT | INTERFACE

      directive @join__type(
        graph: join__Graph!
        key: join__FieldSet
        extension: Boolean! = false
        resolvable: Boolean! = true
        isInterfaceObject: Boolean! = false
      ) repeatable on OBJECT | INTERFACE | UNION | ENUM | INPUT_OBJECT | SCALAR

      directive @join__unionMember(graph: join__Graph!, member: String!) repeatable on UNION

      scalar join__FieldSet

      directive @link(url: String, as: String, for: link__Purpose, import: [link__Import]) repeatable on SCHEMA

      scalar link__Import

      enum link__Purpose {
        """
        \`SECURITY\` features provide metadata necessary to securely resolve fields.
        """
        SECURITY
        """
        \`EXECUTION\` features provide metadata necessary for operation execution.
        """
        EXECUTION
      }

      directive @inaccessible on FIELD_DEFINITION | OBJECT | INTERFACE | UNION | ENUM | ENUM_VALUE | SCALAR | INPUT_OBJECT | INPUT_FIELD_DEFINITION | ARGUMENT_DEFINITION

      enum join__Graph {
        FOO_GRAPHQL @join__graph(name: "FOO_GRAPHQL", url: "https://lol.de")
        FOO2_GRAPHQL @join__graph(name: "FOO2_GRAPHQL", url: "https://trolol.de")
      }

      type Query @join__type(graph: FOO_GRAPHQL) @join__type(graph: FOO2_GRAPHQL) {
        field1: String! @join__field(graph: FOO_GRAPHQL)
        field2: String! @join__field(graph: FOO2_GRAPHQL)
      }

      type Mutation @join__type(graph: FOO_GRAPHQL) @join__type(graph: FOO2_GRAPHQL) {
        field1: ID! @join__field(graph: FOO_GRAPHQL) @inaccessible
        field2: ID! @join__field(graph: FOO2_GRAPHQL)
      }"
    `);
  });

  test("contract: mutation type is not part of the public schema if no fields are included", () => {
    const sdl = /* GraphQL */ `
      schema
        @link(
          url: "https://specs.apollo.dev/federation/v2.3"
          import: ["@tag"]
        ) {
        query: Query
        mutation: Mutation
      }

      type Query {
        field1: String! @tag(name: "include")
      }

      type Mutation {
        field1: ID!
      }
    `;

    const sdl2 = /* GraphQL */ `
      schema
        @link(
          url: "https://specs.apollo.dev/federation/v2.3"
          import: ["@tag"]
        ) {
        query: Query
        mutation: Mutation
      }

      type Query {
        field2: String! @tag(name: "include")
      }

      type Mutation {
        field2: ID!
      }
    `;

    const result = composeSchemaContract(
      [
        {
          typeDefs: parse(sdl),
          name: "FOO_GRAPHQL",
          url: "https://lol.de",
        },
        {
          typeDefs: parse(sdl2),
          name: "FOO2_GRAPHQL",
          url: "https://trolol.de",
        },
      ],
      {
        include: new Set(["include"]),
        exclude: new Set([]),
      },
      true,
    );

    expect(result.errors).toEqual(undefined);
    expect((result as CompositionSuccess).publicSdl).toMatchInlineSnapshot(`
      "type Query {
        field1: String!
        field2: String!
      }"
    `);
    expect(result.supergraphSdl).toMatchInlineSnapshot(`
      "schema @link(url: "https://specs.apollo.dev/link/v1.0") @link(url: "https://specs.apollo.dev/join/v0.3", for: EXECUTION) @link(url: "https://specs.apollo.dev/inaccessible/v0.2", for: SECURITY) {
        query: Query
        mutation: Mutation
      }

      directive @join__enumValue(graph: join__Graph!) repeatable on ENUM_VALUE

      directive @join__graph(name: String!, url: String!) on ENUM_VALUE

      directive @join__field(
        graph: join__Graph
        requires: join__FieldSet
        provides: join__FieldSet
        type: String
        external: Boolean
        override: String
        usedOverridden: Boolean
      ) repeatable on FIELD_DEFINITION | INPUT_FIELD_DEFINITION

      directive @join__implements(graph: join__Graph!, interface: String!) repeatable on OBJECT | INTERFACE

      directive @join__type(
        graph: join__Graph!
        key: join__FieldSet
        extension: Boolean! = false
        resolvable: Boolean! = true
        isInterfaceObject: Boolean! = false
      ) repeatable on OBJECT | INTERFACE | UNION | ENUM | INPUT_OBJECT | SCALAR

      directive @join__unionMember(graph: join__Graph!, member: String!) repeatable on UNION

      scalar join__FieldSet

      directive @link(url: String, as: String, for: link__Purpose, import: [link__Import]) repeatable on SCHEMA

      scalar link__Import

      enum link__Purpose {
        """
        \`SECURITY\` features provide metadata necessary to securely resolve fields.
        """
        SECURITY
        """
        \`EXECUTION\` features provide metadata necessary for operation execution.
        """
        EXECUTION
      }

      directive @inaccessible on FIELD_DEFINITION | OBJECT | INTERFACE | UNION | ENUM | ENUM_VALUE | SCALAR | INPUT_OBJECT | INPUT_FIELD_DEFINITION | ARGUMENT_DEFINITION

      enum join__Graph {
        FOO_GRAPHQL @join__graph(name: "FOO_GRAPHQL", url: "https://lol.de")
        FOO2_GRAPHQL @join__graph(name: "FOO2_GRAPHQL", url: "https://trolol.de")
      }

      type Query @join__type(graph: FOO_GRAPHQL) @join__type(graph: FOO2_GRAPHQL) {
        field1: String! @join__field(graph: FOO_GRAPHQL)
        field2: String! @join__field(graph: FOO2_GRAPHQL)
      }

      type Mutation @join__type(graph: FOO_GRAPHQL) @join__type(graph: FOO2_GRAPHQL) @inaccessible {
        field1: ID! @join__field(graph: FOO_GRAPHQL) @inaccessible
        field2: ID! @join__field(graph: FOO2_GRAPHQL) @inaccessible
      }"
    `);
  });

  test("contract: mutation type is part of the public schema if at least one field is included", async () => {
    const sdl = /* GraphQL */ `
      schema
        @link(
          url: "https://specs.apollo.dev/federation/v2.3"
          import: ["@tag"]
        ) {
        query: Query
        mutation: Mutation
      }

      type Query {
        field1: String! @tag(name: "include")
      }

      type Mutation {
        field1: ID!
      }
    `;

    const sdl2 = /* GraphQL */ `
      schema
        @link(
          url: "https://specs.apollo.dev/federation/v2.3"
          import: ["@tag"]
        ) {
        query: Query
        mutation: Mutation
      }

      type Query {
        field2: String! @tag(name: "include")
      }

      type Mutation {
        field2: ID! @tag(name: "include")
      }
    `;

    const result = composeSchemaContract(
      [
        {
          typeDefs: parse(sdl),
          name: "FOO_GRAPHQL",
          url: "https://lol.de",
        },
        {
          typeDefs: parse(sdl2),
          name: "FOO2_GRAPHQL",
          url: "https://trolol.de",
        },
      ],
      {
        include: new Set(["include"]),
        exclude: new Set([]),
      },
      true,
    );

    expect(result.errors).toEqual(undefined);
    expect((result as CompositionSuccess).publicSdl).toMatchInlineSnapshot(`
      "type Query {
        field1: String!
        field2: String!
      }

      type Mutation {
        field2: ID!
      }"
    `);
    expect(result.supergraphSdl).toMatchInlineSnapshot(`
      "schema @link(url: "https://specs.apollo.dev/link/v1.0") @link(url: "https://specs.apollo.dev/join/v0.3", for: EXECUTION) @link(url: "https://specs.apollo.dev/inaccessible/v0.2", for: SECURITY) {
        query: Query
        mutation: Mutation
      }

      directive @join__enumValue(graph: join__Graph!) repeatable on ENUM_VALUE

      directive @join__graph(name: String!, url: String!) on ENUM_VALUE

      directive @join__field(
        graph: join__Graph
        requires: join__FieldSet
        provides: join__FieldSet
        type: String
        external: Boolean
        override: String
        usedOverridden: Boolean
      ) repeatable on FIELD_DEFINITION | INPUT_FIELD_DEFINITION

      directive @join__implements(graph: join__Graph!, interface: String!) repeatable on OBJECT | INTERFACE

      directive @join__type(
        graph: join__Graph!
        key: join__FieldSet
        extension: Boolean! = false
        resolvable: Boolean! = true
        isInterfaceObject: Boolean! = false
      ) repeatable on OBJECT | INTERFACE | UNION | ENUM | INPUT_OBJECT | SCALAR

      directive @join__unionMember(graph: join__Graph!, member: String!) repeatable on UNION

      scalar join__FieldSet

      directive @link(url: String, as: String, for: link__Purpose, import: [link__Import]) repeatable on SCHEMA

      scalar link__Import

      enum link__Purpose {
        """
        \`SECURITY\` features provide metadata necessary to securely resolve fields.
        """
        SECURITY
        """
        \`EXECUTION\` features provide metadata necessary for operation execution.
        """
        EXECUTION
      }

      directive @inaccessible on FIELD_DEFINITION | OBJECT | INTERFACE | UNION | ENUM | ENUM_VALUE | SCALAR | INPUT_OBJECT | INPUT_FIELD_DEFINITION | ARGUMENT_DEFINITION

      enum join__Graph {
        FOO_GRAPHQL @join__graph(name: "FOO_GRAPHQL", url: "https://lol.de")
        FOO2_GRAPHQL @join__graph(name: "FOO2_GRAPHQL", url: "https://trolol.de")
      }

      type Query @join__type(graph: FOO_GRAPHQL) @join__type(graph: FOO2_GRAPHQL) {
        field1: String! @join__field(graph: FOO_GRAPHQL)
        field2: String! @join__field(graph: FOO2_GRAPHQL)
      }

      type Mutation @join__type(graph: FOO_GRAPHQL) @join__type(graph: FOO2_GRAPHQL) {
        field1: ID! @join__field(graph: FOO_GRAPHQL) @inaccessible
        field2: ID! @join__field(graph: FOO2_GRAPHQL)
      }"
    `);
  });

  test("contract: scalar is inaccessible, despite being included in at least one subraph", async () => {
    const sdl2 = /* GraphQL */ `
      schema
        @link(
          url: "https://specs.apollo.dev/federation/v2.3"
          import: ["@tag"]
        ) {
        query: Query
      }

      type Query {
        field1: Foo!
      }

      type Foo {
        field: Brr @tag(name: "include")
      }

      scalar Brr @tag(name: "include")
    `;

    const sdl = /* GraphQL */ `
      schema
        @link(
          url: "https://specs.apollo.dev/federation/v2.3"
          import: ["@tag"]
        ) {
        query: Query
      }

      type Query {
        c: Int @tag(name: "include")
      }

      scalar Brr
    `;

    const result = composeSchemaContract(
      [
        {
          typeDefs: parse(sdl),
          name: "FOO_GRAPHQL",
          url: "https://lol.de",
        },
        {
          typeDefs: parse(sdl2),
          name: "FOO2_GRAPHQL",
          url: "https://trolol.de",
        },
      ],
      {
        include: new Set(["include"]),
        exclude: new Set([]),
      },
      false,
    );

    expect(result.errors).toEqual(undefined);
    expect((result as CompositionSuccess).publicSdl).toMatchInlineSnapshot(`
      "scalar Brr

      type Query {
        c: Int
      }

      type Foo {
        field: Brr
      }"
    `);
    expect(result.supergraphSdl).toMatchInlineSnapshot(`
      "schema @link(url: "https://specs.apollo.dev/link/v1.0") @link(url: "https://specs.apollo.dev/join/v0.3", for: EXECUTION) @link(url: "https://specs.apollo.dev/inaccessible/v0.2", for: SECURITY) {
        query: Query
      }

      directive @join__enumValue(graph: join__Graph!) repeatable on ENUM_VALUE

      directive @join__graph(name: String!, url: String!) on ENUM_VALUE

      directive @join__field(
        graph: join__Graph
        requires: join__FieldSet
        provides: join__FieldSet
        type: String
        external: Boolean
        override: String
        usedOverridden: Boolean
      ) repeatable on FIELD_DEFINITION | INPUT_FIELD_DEFINITION

      directive @join__implements(graph: join__Graph!, interface: String!) repeatable on OBJECT | INTERFACE

      directive @join__type(
        graph: join__Graph!
        key: join__FieldSet
        extension: Boolean! = false
        resolvable: Boolean! = true
        isInterfaceObject: Boolean! = false
      ) repeatable on OBJECT | INTERFACE | UNION | ENUM | INPUT_OBJECT | SCALAR

      directive @join__unionMember(graph: join__Graph!, member: String!) repeatable on UNION

      scalar join__FieldSet

      directive @link(url: String, as: String, for: link__Purpose, import: [link__Import]) repeatable on SCHEMA

      scalar link__Import

      enum link__Purpose {
        """
        \`SECURITY\` features provide metadata necessary to securely resolve fields.
        """
        SECURITY
        """
        \`EXECUTION\` features provide metadata necessary for operation execution.
        """
        EXECUTION
      }

      directive @inaccessible on FIELD_DEFINITION | OBJECT | INTERFACE | UNION | ENUM | ENUM_VALUE | SCALAR | INPUT_OBJECT | INPUT_FIELD_DEFINITION | ARGUMENT_DEFINITION

      enum join__Graph {
        FOO_GRAPHQL @join__graph(name: "FOO_GRAPHQL", url: "https://lol.de")
        FOO2_GRAPHQL @join__graph(name: "FOO2_GRAPHQL", url: "https://trolol.de")
      }

      scalar Brr @join__type(graph: FOO_GRAPHQL) @join__type(graph: FOO2_GRAPHQL)

      type Query @join__type(graph: FOO_GRAPHQL) @join__type(graph: FOO2_GRAPHQL) {
        c: Int @join__field(graph: FOO_GRAPHQL)
        field1: Foo! @join__field(graph: FOO2_GRAPHQL) @inaccessible
      }

      type Foo @join__type(graph: FOO2_GRAPHQL) {
        field: Brr
      }"
    `);

    const line = result.supergraphSdl
      ?.split("\n")
      .find((line) => line.includes("scalar Brr"));
    expect(line).toEqual(
      `scalar Brr @join__type(graph: FOO_GRAPHQL) @join__type(graph: FOO2_GRAPHQL)`,
    );
  });
  test("contract: required arguments of an included field are included", () => {
    const result = composeSchemaContract(
      [
        {
          name: "a",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@tag"]
              )

            type Query {
              user(id: ID!): String @tag(name: "public")
            }
          `),
        },
      ],
      {
        include: new Set(["public"]),
        exclude: new Set(),
      },
    );

    expect(result.errors).toEqual(undefined);
    expect((result as CompositionSuccess).publicSdl).toMatchInlineSnapshot(`
      "type Query {
        user(id: ID!): String
      }"
    `);
  });

  test("contract: optional arguments of an included field are included", () => {
    const result = composeSchemaContract(
      [
        {
          name: "a",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@tag"]
              )

            type Query {
              users(first: Int): [String] @tag(name: "public")
            }
          `),
        },
      ],
      {
        include: new Set(["public"]),
        exclude: new Set(),
      },
    );

    expect(result.errors).toEqual(undefined);
    expect((result as CompositionSuccess).publicSdl).toMatchInlineSnapshot(`
      "type Query {
        users(first: Int): [String]
      }"
    `);
  });

  test("contract: optional argument with its own tag that is not included is hidden", () => {
    const result = composeSchemaContract(
      [
        {
          name: "a",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@tag"]
              )

            type Query {
              users(first: Int @tag(name: "internal"), after: String): [String]
                @tag(name: "public")
            }
          `),
        },
      ],
      {
        include: new Set(["public"]),
        exclude: new Set(),
      },
    );

    expect(result.errors).toEqual(undefined);
    expect((result as CompositionSuccess).publicSdl).toMatchInlineSnapshot(`
      "type Query {
        users(after: String): [String]
      }"
    `);
  });

  test("contract: untagged argument inherits excluded tag of its field", () => {
    const result = composeSchemaContract(
      [
        {
          name: "a",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@tag"]
              )

            type Query {
              users(first: Int): [String] @tag(name: "internal")
              other: String
            }
          `),
        },
      ],
      {
        include: new Set(),
        exclude: new Set(["internal"]),
      },
    );

    expect(result.errors).toEqual(undefined);
    expect((result as CompositionSuccess).publicSdl).toMatchInlineSnapshot(`
      "type Query {
        other: String
      }"
    `);
  });

  test("contract: required argument with a tag that differs from the field tag fails composition", () => {
    const result = composeSchemaContract(
      [
        {
          name: "a",
          typeDefs: parse(/* GraphQL */ `
            extend schema
              @link(
                url: "https://specs.apollo.dev/federation/v2.3"
                import: ["@tag"]
              )

            type Query {
              user(id: ID! @tag(name: "internal")): String @tag(name: "public")
            }
          `),
        },
      ],
      {
        include: new Set(["public"]),
        exclude: new Set(),
      },
    );

    expect(result.errors).toMatchInlineSnapshot(`
      [
        [GraphQLError: Argument "Query.user(id:)" is @inaccessible but is a required argument of its field.],
      ]
    `);
  });
});

describe("composeSchemaContract: errors introduced by the contract", () => {
  const link = /* GraphQL */ `
    extend schema
      @link(
        url: "https://specs.apollo.dev/federation/v2.3"
        import: ["@key", "@tag"]
      )
  `;
  const excludeInternal = {
    include: new Set<string>(),
    exclude: new Set(["internal"]),
  };

  // These compose as a base graph but fail as a contract. They come from the
  // @inaccessible rules, which must keep running when satisfiability is skipped.
  const cases = [
    {
      title: "excluded type is still referenced by an included field",
      code: "REFERENCED_INACCESSIBLE",
      sdl: /* GraphQL */ `
        type Query {
          a: A @tag(name: "public")
        }
        type A @tag(name: "internal") {
          id: ID!
        }
      `,
    },
    {
      title: "required argument is excluded",
      code: "REQUIRED_INACCESSIBLE",
      sdl: /* GraphQL */ `
        type Query {
          a(id: ID! @tag(name: "internal")): String @tag(name: "public")
        }
      `,
    },
    {
      title: "every Query field is excluded",
      code: "ONLY_INACCESSIBLE_CHILDREN",
      sdl: /* GraphQL */ `
        type Query {
          a: String @tag(name: "internal")
        }
      `,
    },
  ];

  for (const { title, code, sdl } of cases) {
    for (const skipSatisfiability of [false, true]) {
      test(`${title} (skipSatisfiability: ${skipSatisfiability})`, () => {
        const result = composeSchemaContract(
          [{ name: "a", typeDefs: parse(link + sdl) }],
          excludeInternal,
          true,
          { skipSatisfiability },
        );

        expect(result.errors).toContainEqual(
          expect.objectContaining({
            extensions: expect.objectContaining({ code }),
          }),
        );
      });
    }
  }
});

describe("composeSchemaContract: skipSatisfiability", () => {
  // An unsatisfiable graph: "feed" requires User.name, but cannot reach "users"
  // because the key includes a field "feed" only has as @external.
  const services = [
    {
      name: "users",
      typeDefs: parse(/* GraphQL */ `
        extend schema
          @link(
            url: "https://specs.apollo.dev/federation/v2.3"
            import: ["@key"]
          )

        type Query {
          users: [User]
        }

        type User @key(fields: "id name") {
          id: ID!
          name: String!
        }
      `),
    },
    {
      name: "feed",
      typeDefs: parse(/* GraphQL */ `
        extend schema
          @link(
            url: "https://specs.apollo.dev/federation/v2.3"
            import: ["@key", "@external", "@requires"]
          )

        type Query {
          usersByIds(ids: [ID!]!): [User!]!
        }

        extend type User @key(fields: "id") {
          id: ID @external
          name: String! @external
          comments: [String] @requires(fields: "name")
        }
      `),
    },
  ];
  const filter = { include: new Set<string>(), exclude: new Set<string>() };

  test("runs satisfiability by default", () => {
    const result = composeSchemaContract(services, filter);

    expect(result.errors).toContainEqual(
      expect.objectContaining({
        extensions: expect.objectContaining({ code: "SATISFIABILITY_ERROR" }),
      }),
    );
  });

  test("skips satisfiability when asked", () => {
    // Only safe when the base graph already passed composition.
    // This graph does not, which is how the test can see the check was skipped.
    const result = composeSchemaContract(services, filter, true, {
      skipSatisfiability: true,
    });

    expect(result.errors).toBeUndefined();
  });
});
